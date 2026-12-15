// Browser bundle entry: everything the static website needs, exposed as window.BlockSAT.
// Built by scripts/build-web-engine.mjs into docs/assets/engine.js.
export { generateQuestions, GENERATORS, MATH_TOPICS, levelToDifficulty } from "../questions/engine";
export { generateReadingQuestions, READING_TOPICS } from "../questions/reading";
export { newLearner, recordAnswer, chanceCorrect, comfortLevel, overallRating, displayRating } from "../questions/adaptive";
export { nextQuestion, dailyChallenge, dayNumber, MATH_SKILLS, READING_SKILLS } from "../questions/session";
export { createRng } from "../questions/rng";
export { dealPieces, emptyGrid, canPlaceAll } from "../game/dealer";
export { canPlace, canPlaceAnywhere, clearLines, computeClearScore, computePlacementScore, BOARD_SIZE } from "../game/board";
export { levelFromXp, xpForLevel, LEVEL_UNLOCKS, XP_REWARDS } from "../game/leveling";
export { pieceCellCount } from "../game/pieces";
export { READING_PASSAGES } from "../questions/reading-data";
import { READING_PASSAGES as _P } from "../questions/reading-data";
export const READING_PASSAGE_COUNT = _P.length;
