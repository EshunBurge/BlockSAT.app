import { createRng, type Rng } from "./rng";
import { READING_PASSAGES, type ReadingPassage } from "./reading-data";
import { levelToDifficulty } from "./engine";
import type { Difficulty } from "./types";

export type ReadingTopic = "MAIN_IDEA" | "AUTHORS_PURPOSE" | "VOCABULARY" | "INFERENCE" | "EVIDENCE" | "COMMAND_OF_EVIDENCE";

export const READING_TOPICS: ReadingTopic[] = ["MAIN_IDEA", "AUTHORS_PURPOSE", "VOCABULARY", "INFERENCE", "EVIDENCE", "COMMAND_OF_EVIDENCE"];

export interface ReadingQuestion {
  subject: "READING";
  readingTopic: ReadingTopic;
  difficulty: Difficulty;
  prompt: string;
  passage: string;
  choiceA: string;
  choiceB: string;
  choiceC: string;
  choiceD: string;
  correct: "A" | "B" | "C" | "D";
  explanation: string;
  tags: string;
}

export interface ReadingResult {
  question: ReadingQuestion;
  passageId: string;
  /** 1 (easiest) .. 10 (hardest), from the question type and the passage length. */
  level: number;
}

export const READING_BASE_LEVEL: Record<ReadingTopic, number> = {
  MAIN_IDEA: 2,
  AUTHORS_PURPOSE: 3,
  VOCABULARY: 5,
  EVIDENCE: 6,
  INFERENCE: 8,
  COMMAND_OF_EVIDENCE: 9,
};

const MAIN_IDEA = [
  "Which choice best states the main idea of the passage?",
  "What is the central idea of the passage?",
  "Which statement best summarizes the passage as a whole?",
  "Which choice best captures the passage's overall main point?",
];
const PURPOSE = [
  "What is the author's main purpose in the passage?",
  "Why did the author most likely write this passage?",
  "Which choice best describes the author's purpose?",
  "What is the primary purpose of the passage?",
];
const VOCAB = (w: string) => [
  `As used in the passage, what does the word "${w}" most nearly mean?`,
  `In the context of the passage, the word "${w}" most nearly means`,
  `Which of the following is closest in meaning to the word "${w}" as it is used in the passage?`,
  `The word "${w}" as used in the passage most nearly means`,
];
const EVIDENCE = (c: string) => [
  `Which quotation from the passage best supports the idea ${c}?`,
  `Which detail from the passage provides the strongest evidence ${c}?`,
  `The passage most strongly supports the idea ${c} through which quotation?`,
  `Which line from the passage best serves as evidence ${c}?`,
];

interface Spec {
  prompts: string[];
  correct: string;
  wrong: string[];
  explain: string;
}

function specFor(topic: ReadingTopic, p: ReadingPassage): Spec {
  switch (topic) {
    case "MAIN_IDEA":
      return { prompts: MAIN_IDEA, correct: p.mainIdea.correct, wrong: p.mainIdea.wrong, explain: `The passage as a whole is about this: "${p.mainIdea.correct}" The other choices misstate a detail, go beyond the text, or contradict it.` };
    case "AUTHORS_PURPOSE":
      return { prompts: PURPOSE, correct: p.purpose.correct, wrong: p.purpose.wrong, explain: `The content and tone show the author wrote ${p.purpose.correct}.` };
    case "VOCABULARY":
      return { prompts: VOCAB(p.vocab.word), correct: p.vocab.correctMeaning, wrong: p.vocab.wrongMeanings, explain: `In this passage, "${p.vocab.word}" means "${p.vocab.correctMeaning}." Test each choice by putting it in place of the word and rereading the sentence.` };
    case "INFERENCE":
      return { prompts: [p.inference.question], correct: p.inference.correct, wrong: p.inference.wrong, explain: `The passage supports this inference: "${p.inference.correct}" It is suggested by the text without being stated outright.` };
    default:
      return { prompts: EVIDENCE(p.evidence.claim), correct: p.evidence.correctQuote, wrong: p.evidence.wrongQuotes, explain: `The quotation "${p.evidence.correctQuote}" most directly supports ${p.evidence.claim}. The other quotations are related to the topic but do not back up that claim.` };
  }
}

export function buildReadingQuestion(p: ReadingPassage, topic: ReadingTopic, rng: Rng): ReadingResult {
  const spec = specFor(topic, p);
  const wrong = [...new Set(spec.wrong.filter((w) => w !== spec.correct))];
  if (wrong.length < 3) throw new Error(`passage ${p.id} has fewer than 3 distinct wrong choices for ${topic}`);
  const choices = rng.shuffle([spec.correct, ...rng.shuffle(wrong).slice(0, 3)]);
  const words = p.text.split(/\s+/).length;
  const level = Math.max(1, Math.min(10, READING_BASE_LEVEL[topic] + (words >= 110 ? 1 : words <= 70 ? -1 : 0)));
  const letters = ["A", "B", "C", "D"] as const;
  return {
    passageId: p.id,
    level,
    question: {
      subject: "READING",
      readingTopic: topic,
      difficulty: levelToDifficulty(level),
      prompt: rng.pick(spec.prompts),
      passage: p.text,
      choiceA: choices[0],
      choiceB: choices[1],
      choiceC: choices[2],
      choiceD: choices[3],
      correct: letters[choices.indexOf(spec.correct)],
      explanation: spec.explain,
      tags: `${p.genre},${topic.toLowerCase().replace(/_/g, "-")},${p.id}`,
    },
  };
}

export interface ReadingOptions {
  topics?: ReadingTopic[];
  rng: Rng;
  /** Prompt+passage keys already shown, so a session does not repeat a question. */
  exclude?: Set<string>;
  /** Prefer questions near this level when more than one fits. */
  level?: number;
}

export const readingKey = (q: Pick<ReadingQuestion, "prompt" | "passage" | "choiceA">) => `${q.passage.slice(0, 40)}|${q.prompt}`;

/** One Reading question: a random passage x topic pair that has not been used yet (reuses one only when every pair is used). */
export function generateOneReading({ topics = READING_TOPICS, rng, exclude = new Set(), level }: ReadingOptions): ReadingResult {
  const pairs = rng.shuffle(READING_PASSAGES.flatMap((p) => topics.map((t) => [p, t] as const)));
  let best: ReadingResult | null = null;
  let bestGap = Infinity;
  let tried = 0;
  for (const [p, t] of pairs) {
    const r = buildReadingQuestion(p, t, rng);
    if (exclude.has(readingKey(r.question))) continue;
    if (level === undefined) return r;
    const gap = Math.abs(r.level - level);
    if (gap < bestGap) {
      best = r;
      bestGap = gap;
    }
    if (gap <= 1 || ++tried > 12) break;
  }
  if (best) return best;
  const [p, t] = pairs[0];
  return buildReadingQuestion(p, t, rng);
}

export function generateReadingQuestions(opts: { count: number; seed?: number; topics?: ReadingTopic[]; exclude?: Set<string> }): ReadingQuestion[] {
  const rng = createRng(opts.seed ?? Date.now());
  const seen = new Set(opts.exclude ?? []);
  const out: ReadingQuestion[] = [];
  for (let i = 0; i < opts.count * 3 && out.length < opts.count; i++) {
    const { question } = generateOneReading({ topics: opts.topics, rng, exclude: seen });
    const key = readingKey(question);
    if (seen.has(key)) break; // every combination is used
    seen.add(key);
    out.push(question);
  }
  return out;
}
