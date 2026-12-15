import { createRng, type Rng } from "./rng";
import { generateQuestions, levelToDifficulty, GENERATORS, MATH_TOPICS } from "./engine";
import { generateOneReading, READING_TOPICS, READING_BASE_LEVEL, readingKey, type ReadingTopic } from "./reading";
import { planNext, START_RATING, type LearnerState, type Plan } from "./adaptive";
import type { Difficulty, GeneratedQuestion } from "./types";

/** One question in a shape the game can show directly, whichever subject it came from. */
export interface PlayableQuestion {
  id: string;
  subject: "MATH" | "READING";
  /** Skill key used by the learner model: a math topic or a reading topic. */
  skill: string;
  /** Generator id (math) or reading topic, used to schedule reviews. */
  template: string;
  level: number;
  difficulty: Difficulty;
  passage?: string;
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export type Subject = "MATH" | "READING" | "MIXED";

export const MATH_SKILLS: string[] = MATH_TOPICS;
export const READING_SKILLS: string[] = READING_TOPICS;

export const key = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

function fromMath(q: GeneratedQuestion, level: number): PlayableQuestion {
  const choices = [q.choiceA, q.choiceB, q.choiceC, q.choiceD] as PlayableQuestion["choices"];
  return {
    id: key(q.prompt),
    subject: "MATH",
    skill: q.mathTopic,
    template: q.tags.split(",")[0],
    level,
    difficulty: q.difficulty,
    prompt: q.prompt,
    choices,
    correctIndex: "ABCD".indexOf(q.correct) as 0 | 1 | 2 | 3,
    explanation: q.explanation,
  };
}

/** Skills with a generator that can produce this level. */
const mathRange = (topic: string): [number, number] => {
  const gens = GENERATORS.filter((g) => g.topic === topic);
  return [Math.min(...gens.map((g) => g.levels[0])), Math.max(...gens.map((g) => g.levels[1]))];
};

/** Narrows a skill's level range to the band, never leaving it empty. */
function bandClamp(edge: number, [lo, hi]: [number, number], band?: [number, number]): number {
  if (!band) return edge;
  const a = Math.max(lo, band[0]);
  const b = Math.min(hi, band[1]);
  if (a > b) return edge === lo ? lo : hi; // band misses this skill's range entirely: keep its own range
  return edge === lo ? a : b;
}

export interface NextOptions {
  subject: Subject;
  seed: number;
  /** Ids of questions already shown this session. */
  seen?: Set<string>;
  /** Optional band of levels (inclusive) to keep Math questions inside, e.g. from a difficulty setting. */
  levelBand?: [number, number];
}

export interface NextResult {
  question: PlayableQuestion;
  plan: Plan;
}

/** Chooses the next question for this learner and generates it. */
export function nextQuestion(state: LearnerState, { subject, seed, seen = new Set(), levelBand }: NextOptions): NextResult {
  const rng = createRng(seed);
  const skills = subject === "MATH" ? MATH_SKILLS : subject === "READING" ? READING_SKILLS : [...MATH_SKILLS, ...READING_SKILLS];
  const plan = planNext(state, {
    skills,
    rng,
    minLevel: (k) => (READING_SKILLS.includes(k) ? 1 : bandClamp(mathRange(k)[0], mathRange(k), levelBand)),
    maxLevel: (k) => (READING_SKILLS.includes(k) ? 10 : bandClamp(mathRange(k)[1], mathRange(k), levelBand)),
    fixedLevel: (k) => (READING_SKILLS.includes(k) ? READING_BASE_LEVEL[k as ReadingTopic] : undefined),
    groupRating: () => {
      const seen = READING_SKILLS.map((k) => state.skills[k]).filter((x) => x && x.attempts > 0);
      return seen.length ? seen.reduce((a, x) => a + x.rating, 0) / seen.length : START_RATING;
    },
  });

  if (READING_SKILLS.includes(plan.skill)) {
    const readSeen = new Set<string>();
    const r = generateOneReading({ topics: [plan.skill as (typeof READING_TOPICS)[number]], rng, level: plan.level, exclude: readSeen });
    const q = r.question;
    let id = key(readingKey(q));
    // A passage question only repeats if the learner has seen every combination.
    for (let i = 0; i < 20 && seen.has(id); i++) {
      const again = generateOneReading({ topics: [plan.skill as (typeof READING_TOPICS)[number]], rng, level: plan.level });
      id = key(readingKey(again.question));
      if (!seen.has(id)) return { plan, question: readingToPlayable(again.question, again.level, id) };
    }
    return { plan, question: readingToPlayable(q, r.level, id) };
  }

  const [lo, hi] = mathRange(plan.skill);
  const level = Math.max(lo, Math.min(hi, plan.level));
  const question = pickMath(plan.skill, level, rng, seen, plan.template);
  return { plan, question };
}

/**
 * One Math question for a skill. generateQuestions() takes the first template in the pool when asked for a
 * single question, so the template is chosen here, at random, to keep a topic's questions varied. A review
 * retries its own template first; a template that has run out of unseen instances gives way to a sibling.
 */
function pickMath(skill: string, level: number, rng: Rng, seen: Set<string>, template?: string): PlayableQuestion {
  const [lo, hi] = mathRange(skill);
  const topicGens = GENERATORS.filter((g) => g.topic === skill);
  const fits = (spread: number) => topicGens.filter((g) => g.levels[0] <= level + spread && g.levels[1] >= level - spread);
  let last: PlayableQuestion | null = null;
  for (let i = 0; i < 40; i++) {
    const spread = i < 24 ? 0 : 1;
    const own = template ? topicGens.find((g) => g.id === template) : undefined;
    const candidates = fits(spread);
    const gen = i < 6 && own && own.levels[0] <= level && own.levels[1] >= level ? own : candidates.length ? rng.pick(candidates) : rng.pick(topicGens);
    const L = Math.max(gen.levels[0], Math.min(gen.levels[1], level));
    const [q] = generateQuestions({ count: 1, seed: Math.floor(rng.next() * 2 ** 31), levels: [L, L], topics: [skill as never], generators: [gen] });
    if (!q) continue;
    last = fromMath(q, Math.max(lo, Math.min(hi, level)));
    if (!seen.has(last.id)) return last;
  }
  return last ?? fromMath(generateQuestions({ count: 1, seed: Math.floor(rng.next() * 2 ** 31), topics: [skill as never] })[0], level);
}

function readingToPlayable(q: ReturnType<typeof generateOneReading>["question"], level: number, id: string): PlayableQuestion {
  return {
    id,
    subject: "READING",
    skill: q.readingTopic,
    template: q.readingTopic,
    level,
    difficulty: levelToDifficulty(level),
    passage: q.passage,
    prompt: q.prompt,
    choices: [q.choiceA, q.choiceB, q.choiceC, q.choiceD],
    correctIndex: "ABCD".indexOf(q.correct) as 0 | 1 | 2 | 3,
    explanation: q.explanation,
  };
}

/** Days since 2024-01-01 in local time, as a stable id for a calendar day. */
export function dayNumber(d = new Date()): number {
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2024, 0, 1)) / 86400000);
}

/**
 * Daily challenge: the same ten questions for everyone on a given day,
 * climbing from easy to hard, alternating Math and Reading.
 */
export function dailyChallenge(day: number): PlayableQuestion[] {
  const rng = createRng(day * 2654435761);
  const out: PlayableQuestion[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const level = Math.min(10, 2 + i);
    if (i % 2 === 0) {
      const topic = rng.pick(MATH_SKILLS);
      const [lo, hi] = mathRange(topic);
      const L = Math.max(lo, Math.min(hi, level));
      const p = pickMath(topic, L, rng, seen);
      seen.add(p.id);
      out.push(p);
    } else {
      const r = generateOneReading({ rng, level });
      out.push(readingToPlayable(r.question, r.level, key(readingKey(r.question))));
    }
  }
  return out;
}
