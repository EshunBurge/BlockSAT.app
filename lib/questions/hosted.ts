/**
 * Server-side glue for the hosted app: picks the next question for a player with
 * the adaptive learner, stores it so the answer endpoint can grade it, and feeds
 * the result back into the learner.
 */
import { prisma } from "@/lib/db";
import { newLearner, recordAnswer, type LearnerState } from "./adaptive";
import { key, nextQuestion, type PlayableQuestion } from "./session";
import { readingKey } from "./reading";
import { MATH_TOPICS } from "./engine";
import type { Difficulty, PracticeFocus } from "@prisma/client";

const BANDS: Record<Difficulty, [number, number]> = { EASY: [1, 5], MEDIUM: [3, 8], HARD: [5, 10] };
const MATH_SET = new Set<string>(MATH_TOPICS);

export function parseLearner(raw: string | null | undefined): LearnerState {
  if (!raw) return newLearner();
  try {
    const s = JSON.parse(raw) as LearnerState;
    if (s && s.version === 1 && typeof s.answered === "number" && s.skills && Array.isArray(s.review)) return s;
  } catch {
    /* fall through to a fresh learner */
  }
  return newLearner();
}

/** Tags carry what the learner needs to score an answer later: template, skill and level. */
export const encodeTags = (q: PlayableQuestion) => `adaptive,${q.template},${q.skill},L${q.level}`;

export function decodeTags(tags: string | null): { template: string; skill: string; level: number } | null {
  const parts = (tags ?? "").split(",");
  if (parts[0] !== "adaptive" || parts.length < 4) return null;
  const level = Number(parts[3].replace(/^L/, ""));
  return Number.isFinite(level) ? { template: parts[1], skill: parts[2], level } : null;
}

export function subjectFor(focus: PracticeFocus, param: string | null): "MATH" | "READING" | "MIXED" {
  if (param === "MATH" || param === "READING") return param;
  return focus === "BOTH" ? "MIXED" : focus;
}

/** Picks, stores and returns the next question, without its answer. */
export async function serveAdaptiveQuestion(profileId: string, subjectParam: string | null, difficulty: Difficulty | undefined) {
  const profile = await prisma.profile.findUniqueOrThrow({ where: { id: profileId }, select: { learnerState: true, practiceFocus: true } });
  const state = parseLearner(profile.learnerState);

  // Never repeat something the player answered recently.
  const recent = await prisma.questionResponse.findMany({
    where: { profileId },
    orderBy: { createdAt: "desc" },
    take: 400,
    select: { question: { select: { prompt: true, passage: true } } },
  });
  // Ids must be built the way the engine builds them: Reading questions are keyed by passage and prompt, Math by prompt.
  const seen = new Set(recent.map(({ question: q }) => key(q.passage ? readingKey({ passage: q.passage, prompt: q.prompt, choiceA: "" }) : q.prompt)));

  const { question: q, plan } = nextQuestion(state, {
    subject: subjectFor(profile.practiceFocus, subjectParam),
    seed: Math.floor(Math.random() * 2 ** 31),
    seen,
    levelBand: difficulty ? BANDS[difficulty] : undefined,
  });

  const isMath = MATH_SET.has(q.skill);
  const data = {
    subject: q.subject,
    readingTopic: isMath ? null : (q.skill as never),
    mathTopic: isMath ? (q.skill as never) : null,
    difficulty: q.difficulty,
    prompt: q.prompt,
    passage: q.passage ?? null,
    choiceA: q.choices[0],
    choiceB: q.choices[1],
    choiceC: q.choices[2],
    choiceD: q.choices[3],
    correct: "ABCD"[q.correctIndex],
    explanation: q.explanation,
    tags: encodeTags(q),
    source: "adaptive",
  };
  // Reuse the stored row when the same question has been generated before, so the table stays small.
  const existing = await prisma.question.findFirst({ where: { source: "adaptive", prompt: q.prompt, passage: data.passage, choiceA: data.choiceA } });
  const row = existing ?? (await prisma.question.create({ data }));
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { correct, explanation, ...safe } = row;
  return { question: safe, plan: plan.reason };
}

/** Updates the player's learner after an answer; a no-op for questions that were not adaptive. */
export async function recordLearnerAnswer(profileId: string, tags: string | null, correct: boolean) {
  const meta = decodeTags(tags);
  if (!meta) return;
  const profile = await prisma.profile.findUnique({ where: { id: profileId }, select: { learnerState: true } });
  if (!profile) return;
  const next = recordAnswer(parseLearner(profile.learnerState), { ...meta, correct });
  await prisma.profile.update({ where: { id: profileId }, data: { learnerState: JSON.stringify(next) } });
}
