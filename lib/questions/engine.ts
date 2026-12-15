import { createRng, type Rng } from "./rng";
import { GENERATORS } from "./templates";
import { numericValue } from "./format";
import type { Difficulty, Draft, GeneratedQuestion, Generator, MathTopic } from "./types";

export const MATH_TOPICS: MathTopic[] = ["ALGEBRA", "GEOMETRY", "ADVANCED_MATH", "FUNCTIONS", "DATA_ANALYSIS", "WORD_PROBLEMS", "STATISTICS"];

export interface GenerateOptions {
  count: number;
  /** Same seed + options always yields the same questions. */
  seed?: number;
  topics?: MathTopic[];
  /** Inclusive difficulty-level window, 1 (easiest) to 10 (hardest). */
  levels?: [number, number];
  /** Prompts already in use (e.g. the existing bank) that must not be repeated. */
  exclude?: Set<string>;
  /** Override the template set (used by tests). */
  generators?: Generator[];
}

export function levelToDifficulty(level: number): Difficulty {
  return level <= 3 ? "EASY" : level <= 7 ? "MEDIUM" : "HARD";
}

export function difficultyToLevels(d: Difficulty): [number, number] {
  return d === "EASY" ? [1, 3] : d === "MEDIUM" ? [4, 7] : [8, 10];
}

/** Last-resort distractors for plain integers, so a question never ships with fewer than 4 choices. */
function neighbours(answer: string, rng: Rng): string[] {
  const m = /^(-?\d+)(%|π)?$/.exec(answer);
  if (!m) return [];
  const n = Number(m[1]);
  const suffix = m[2] ?? "";
  return rng.shuffle([1, -1, 2, -2, 10, -10, 5, -5]).map((d) => `${n + d}${suffix}`);
}

type Kind = "int" | "frac" | "pct" | "pi" | "other";
function kindOf(text: string): Kind {
  if (/^-?\d+$/.test(text)) return "int";
  if (/^-?\d+\/\d+$/.test(text)) return "frac";
  if (/^-?\d+%$/.test(text)) return "pct";
  if (/^-?\d+π$/.test(text)) return "pi";
  return "other";
}

/** A distractor in a different format from the answer (a fraction next to integers) gives the answer away. */
function sameFormat(answer: string, value: string): boolean {
  const a = kindOf(answer);
  const v = kindOf(value);
  return a === v || (a === "frac" && v === "int");
}

function buildChoices(draft: Draft, rng: Rng): { choices: string[]; shown: Draft["traps"] } {
  const chosen: string[] = [];
  const shown: Draft["traps"] = [];
  const seen = new Set([draft.answer]);
  // Prefer traps with different explanations, so the options test different misconceptions.
  for (const trap of rng.shuffle(draft.traps)) {
    if (seen.has(trap.value) || !sameFormat(draft.answer, trap.value)) continue;
    seen.add(trap.value);
    chosen.push(trap.value);
    shown.push(trap);
    if (chosen.length === 3) break;
  }
  for (const filler of neighbours(draft.answer, rng)) {
    if (chosen.length === 3) break;
    if (!seen.has(filler)) {
      seen.add(filler);
      chosen.push(filler);
    }
  }
  if (chosen.length < 3) throw new Error("could not build 3 distinct distractors");

  const all = [draft.answer, ...chosen];
  const values = all.map(numericValue);
  const ordered = values.every((v) => v !== null)
    ? [...all].sort((a, b) => (numericValue(a) as number) - (numericValue(b) as number))
    : rng.shuffle(all);
  return { choices: ordered, shown };
}

/** "1x" reads as a typo: drop a coefficient of 1 that sits in front of a letter (not inside 21x or 0.1x). */
const tidy = (text: string) => text.replace(/(^|[^\d.\w])1(?=[a-z])/g, "$1");

function toQuestion(gen: Generator, level: number, draft: Draft, rng: Rng): GeneratedQuestion {
  if (draft.check !== draft.answer) {
    throw new Error(`[${gen.id}] answer ${draft.answer} failed independent check (${draft.check}) for: ${draft.prompt}`);
  }
  const { choices, shown } = buildChoices(draft, rng);
  const letters = ["A", "B", "C", "D"] as const;
  const mistakes = shown
    .slice(0, 2)
    .map((t) => `Choosing ${t.value}: ${t.why}.`)
    .join(" ");
  return {
    subject: "MATH",
    mathTopic: gen.topic,
    difficulty: levelToDifficulty(level),
    prompt: tidy(draft.prompt),
    choiceA: choices[0],
    choiceB: choices[1],
    choiceC: choices[2],
    choiceD: choices[3],
    correct: letters[choices.indexOf(draft.answer)],
    explanation: tidy(mistakes ? `${draft.explanation} Common mistakes — ${mistakes}` : draft.explanation),
    tags: [gen.id, ...draft.tags].join(","),
  };
}

/**
 * Generates `count` verified, de-duplicated math questions.
 *
 * Generators are visited round-robin so topics stay balanced. Each template
 * picks a difficulty level inside the requested window and builds its problem
 * from a chosen answer, so every question has exactly one clean solution.
 */
export function generateQuestions(options: GenerateOptions): GeneratedQuestion[] {
  const rng = createRng(options.seed ?? Date.now());
  const [lo, hi] = options.levels ?? [1, 10];
  const topics = new Set(options.topics ?? MATH_TOPICS);
  const pool = (options.generators ?? GENERATORS).filter((g) => topics.has(g.topic) && g.levels[0] <= hi && g.levels[1] >= lo);
  if (pool.length === 0) return [];

  const seen = new Set(options.exclude ?? []);
  const out: GeneratedQuestion[] = [];
  const maxAttempts = options.count * 40 + 200;

  for (let attempt = 0, i = 0; out.length < options.count && attempt < maxAttempts; attempt++, i++) {
    const gen = pool[i % pool.length];
    const level = rng.int(Math.max(lo, gen.levels[0]), Math.min(hi, gen.levels[1]));
    let draft: Draft;
    try {
      draft = gen.make(rng, level);
    } catch (err) {
      if (err instanceof Error && /no .*instance|distractors|zero denominator/.test(err.message)) continue;
      throw err;
    }
    if (seen.has(draft.prompt)) continue;
    let question: GeneratedQuestion;
    try {
      question = toQuestion(gen, level, draft, rng);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith("could not build")) continue;
      throw err; // a failed independent check is a bug in a template: fail loudly
    }
    seen.add(draft.prompt);
    out.push(question);
  }
  return out;
}

export { GENERATORS };
