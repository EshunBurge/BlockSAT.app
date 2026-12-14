import type { Rng } from "./rng";

export type MathTopic =
  | "ALGEBRA"
  | "GEOMETRY"
  | "ADVANCED_MATH"
  | "FUNCTIONS"
  | "DATA_ANALYSIS"
  | "WORD_PROBLEMS"
  | "STATISTICS";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

/** A wrong answer a student would plausibly pick, with the mistake that leads to it. */
export interface Trap {
  value: string;
  why: string;
}

/** What a generator produces before the engine turns it into a 4-choice question. */
export interface Draft {
  prompt: string;
  answer: string;
  traps: Trap[];
  /** Worked solution shown after the student answers. */
  explanation: string;
  tags: string[];
  /**
   * The answer recomputed by an independent route (brute-force search,
   * substitution, exact arithmetic). The engine refuses any question where
   * this differs from `answer`.
   */
  check: string;
}

export interface Generator {
  id: string;
  topic: MathTopic;
  /** Inclusive range of difficulty levels (1 easiest .. 10 hardest) this template supports. */
  levels: [number, number];
  make(rng: Rng, level: number): Draft;
}

export interface GeneratedQuestion {
  subject: "MATH";
  mathTopic: MathTopic;
  difficulty: Difficulty;
  prompt: string;
  choiceA: string;
  choiceB: string;
  choiceC: string;
  choiceD: string;
  correct: "A" | "B" | "C" | "D";
  explanation: string;
  tags: string;
}
