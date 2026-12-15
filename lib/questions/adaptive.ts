import type { Rng } from "./rng";

/**
 * Learner model: one rating per skill on the same 1..10 scale as question levels.
 *
 * The chance of a correct answer is modelled as p = 1 / (1 + e^(-K (rating - level))).
 * Each answer nudges the rating by step * (correct - p), with a large step for a
 * new skill that shrinks as evidence builds. Questions are then aimed at a
 * success rate near TARGET_SUCCESS, which is hard enough to learn from and easy
 * enough to keep going. Missed templates come back later on a Leitner schedule.
 */
export const SLOPE = 0.7;
export const TARGET_SUCCESS = 0.7;
export const START_RATING = 3;

export interface SkillState {
  rating: number;
  attempts: number;
  correct: number;
  /** Last results, newest last, capped at 10. */
  recent: boolean[];
  /** Value of `answered` when this skill was last asked. */
  lastSeen: number;
}

export interface ReviewItem {
  skill: string;
  template: string;
  level: number;
  /** Leitner box: 0 is retried soon, higher boxes wait longer. */
  box: number;
  dueAt: number;
}

export interface LearnerState {
  version: 1;
  answered: number;
  skills: Record<string, SkillState>;
  review: ReviewItem[];
}

export interface Answer {
  skill: string;
  template: string;
  level: number;
  correct: boolean;
}

export type PlanReason = "review" | "stretch" | "weakest" | "balanced" | "new";

export interface Plan {
  skill: string;
  level: number;
  reason: PlanReason;
  /** Set when a missed template is being retried with fresh numbers. */
  template?: string;
}

const REVIEW_GAPS = [3, 8, 20];
const MAX_REVIEW = 30;

export const newLearner = (): LearnerState => ({ version: 1, answered: 0, skills: {}, review: [] });

export const clamp = (n: number, lo = 1, hi = 10) => Math.max(lo, Math.min(hi, n));

export function chanceCorrect(rating: number, level: number): number {
  return 1 / (1 + Math.exp(-SLOPE * (rating - level)));
}

/** Level at which the learner is expected to succeed TARGET_SUCCESS of the time. */
export function comfortLevel(rating: number): number {
  return rating - Math.log(TARGET_SUCCESS / (1 - TARGET_SUCCESS)) / SLOPE;
}

function skillOf(state: LearnerState, skill: string): SkillState {
  return state.skills[skill] ?? { rating: START_RATING, attempts: 0, correct: 0, recent: [], lastSeen: -1 };
}

/** Returns a new state; the input is not modified. */
export function recordAnswer(state: LearnerState, a: Answer): LearnerState {
  const s = skillOf(state, a.skill);
  const p = chanceCorrect(s.rating, a.level);
  const step = Math.max(0.25, 1.6 / Math.sqrt(1 + s.attempts / 2));
  const rating = clamp(s.rating + step * ((a.correct ? 1 : 0) - p), 1, 10);
  const answered = state.answered + 1;
  let review = state.review.filter((r) => !(r.skill === a.skill && r.template === a.template));
  const old = state.review.find((r) => r.skill === a.skill && r.template === a.template);
  if (!a.correct) {
    review.push({ skill: a.skill, template: a.template, level: a.level, box: 0, dueAt: answered + REVIEW_GAPS[0] });
  } else if (old) {
    const box = old.box + 1;
    if (box < REVIEW_GAPS.length) review.push({ ...old, box, dueAt: answered + REVIEW_GAPS[box] });
  }
  review = review.sort((x, y) => x.dueAt - y.dueAt).slice(0, MAX_REVIEW);
  return {
    version: 1,
    answered,
    review,
    skills: {
      ...state.skills,
      [a.skill]: {
        rating,
        attempts: s.attempts + 1,
        correct: s.correct + (a.correct ? 1 : 0),
        recent: [...s.recent, a.correct].slice(-10),
        lastSeen: answered,
      },
    },
  };
}

/** Higher means the skill needs more practice. */
function need(state: LearnerState, skill: string, mean: number): number {
  const s = skillOf(state, skill);
  if (s.attempts < 3) return 2.5; // not enough evidence yet: sample it
  const recent = s.recent.length ? s.recent.filter(Boolean).length / s.recent.length : 0.5;
  const deficit = Math.max(0, mean - s.rating) / 3;
  const stale = Math.min(1, (state.answered - s.lastSeen) / 25);
  return 0.5 + (1 - recent) * 1.5 + deficit + stale * 0.5;
}

export interface PlanOptions {
  skills: string[];
  /** Restrict review items to skills in `skills`. */
  rng: Rng;
  /** Max level available per skill (reading levels are fixed by question type). */
  maxLevel?: (skill: string) => number;
  minLevel?: (skill: string) => number;
  /** For skills whose questions have a fixed difficulty (Reading types), that level. */
  fixedLevel?: (skill: string) => number | undefined;
  /** Rating to compare a fixed-level skill against: the group's rating, so an untried hard type is not stuck at the starting rating. */
  groupRating?: (skill: string) => number;
}

/** Picks what to ask next: a due review, otherwise a skill weighted by need at a level near the comfort zone. */
export function planNext(state: LearnerState, { skills, rng, maxLevel, minLevel, fixedLevel, groupRating }: PlanOptions): Plan {
  const hi = (k: string) => maxLevel?.(k) ?? 10;
  const lo = (k: string) => minLevel?.(k) ?? 1;
  // A due review is asked on every other question at most, so a struggling learner still meets new material.
  const due = state.answered % 2 === 0 ? state.review.find((r) => r.dueAt <= state.answered && skills.includes(r.skill)) : undefined;
  if (due) {
    const s = skillOf(state, due.skill);
    return { skill: due.skill, template: due.template, level: clamp(Math.round(Math.min(due.level, comfortLevel(s.rating) + 0.5)), lo(due.skill), hi(due.skill)), reason: "review" };
  }
  const ratings = skills.map((k) => skillOf(state, k).rating);
  const mean = ratings.reduce((a, b) => a + b, 0) / Math.max(1, ratings.length);
  const weights = skills.map((k) => {
    const fixed = fixedLevel?.(k);
    const n = need(state, k, mean);
    if (fixed === undefined) return n;
    // A type with a set difficulty is a good pick only when that difficulty is near what this learner can handle.
    const target = comfortLevel(groupRating ? groupRating(k) : skillOf(state, k).rating) + 0.5;
    return n * Math.exp(-Math.pow(fixed - target, 2) / 8);
  });
  let roll = rng.next() * weights.reduce((a, b) => a + b, 0);
  let idx = 0;
  while (idx < weights.length - 1 && (roll -= weights[idx]) > 0) idx++;
  const skill = skills[idx];
  const s = skillOf(state, skill);
  const stretch = state.answered > 0 && state.answered % 6 === 5;
  const fixed = fixedLevel?.(skill);
  const target = fixed ?? comfortLevel(s.rating) + (stretch ? 1 : rng.int(-1, 1) * 0.6);
  const reason: PlanReason = stretch ? "stretch" : s.attempts < 3 ? "new" : weights[idx] >= 2 ? "weakest" : "balanced";
  return { skill, level: clamp(Math.round(target), lo(skill), hi(skill)), reason };
}

/** Rating for display: 1..10 rounded to one decimal. */
export const displayRating = (s?: SkillState) => Math.round((s?.rating ?? START_RATING) * 10) / 10;

export function overallRating(state: LearnerState, skills: string[]): number {
  const seen = skills.map((k) => state.skills[k]).filter((s): s is SkillState => !!s && s.attempts > 0);
  if (!seen.length) return START_RATING;
  return Math.round((seen.reduce((a, s) => a + s.rating, 0) / seen.length) * 10) / 10;
}
