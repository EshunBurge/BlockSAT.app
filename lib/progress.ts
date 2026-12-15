/** Shared shape and helpers for the progress dashboard. */
export interface TopicStat {
  key: string;
  label: string;
  subject: "READING" | "MATH";
  answered: number;
  correct: number;
  avgMs: number;
}

export interface ProgressDTO {
  daily: { date: string; answered: number; correct: number }[]; // last 30 days, oldest first
  activity: { date: string; count: number }[]; // last 84 days, oldest first
  topics: TopicStat[];
  scores: { date: string; score: number }[]; // last 15 finished games, oldest first
  achievements: { slug: string; name: string; description: string; icon: string; xpReward: number; unlockedAt: string | null }[];
  week: { answered: number; correct: number; prevAnswered: number; prevCorrect: number };
  avgResponseMs: number;
}

export const TOPIC_LABELS: Record<string, string> = {
  MAIN_IDEA: "Main idea",
  VOCABULARY: "Vocabulary in context",
  INFERENCE: "Inference",
  EVIDENCE: "Evidence",
  AUTHORS_PURPOSE: "Author's purpose",
  COMMAND_OF_EVIDENCE: "Command of evidence",
  ALGEBRA: "Algebra",
  GEOMETRY: "Geometry",
  ADVANCED_MATH: "Advanced math",
  FUNCTIONS: "Functions",
  DATA_ANALYSIS: "Data analysis",
  WORD_PROBLEMS: "Word problems",
  STATISTICS: "Statistics",
};

export function pct(correct: number, answered: number) {
  return answered > 0 ? Math.round((correct / answered) * 100) : 0;
}

/** Day key (YYYY-MM-DD) of a date that has already been shifted into the viewer's timezone. */
export function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}
