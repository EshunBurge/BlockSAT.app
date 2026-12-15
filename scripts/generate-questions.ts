/**
 * Generate verified math questions with the algorithmic engine in lib/questions.
 *
 *   npm run questions:generate -- --count 500 --seed 42
 *   npm run questions:generate -- --count 200 --topics ALGEBRA,GEOMETRY --levels 4-8 --out /tmp/q.json
 *   npm run questions:generate -- --count 1000 --merge     # append to prisma/seed-data/questions.json
 */
import fs from "fs";
import path from "path";
import { generateQuestions, MATH_TOPICS } from "../lib/questions/engine";
import type { MathTopic } from "../lib/questions/types";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const count = Number(arg("count") ?? 100);
const seed = arg("seed") !== undefined ? Number(arg("seed")) : Date.now() % 2 ** 31;
const topics = arg("topics")?.split(",").map((t) => t.trim().toUpperCase()) as MathTopic[] | undefined;
const levelArg = arg("levels")?.split("-").map(Number);
const merge = process.argv.includes("--merge");
const bankPath = path.join(__dirname, "..", "prisma", "seed-data", "questions.json");
const outPath = arg("out") ?? (merge ? bankPath : path.join(process.cwd(), "generated-questions.json"));

if (topics?.some((t) => !MATH_TOPICS.includes(t))) throw new Error(`Unknown topic. Valid: ${MATH_TOPICS.join(", ")}`);
if (!Number.isInteger(count) || count < 1) throw new Error("--count must be a positive integer");

const existing: Array<{ prompt: string }> = merge && fs.existsSync(bankPath) ? JSON.parse(fs.readFileSync(bankPath, "utf-8")) : [];
const questions = generateQuestions({
  count,
  seed,
  topics,
  levels: levelArg && levelArg.length === 2 ? [levelArg[0], levelArg[1]] : undefined,
  exclude: new Set(existing.map((q) => q.prompt)),
});

const result = merge ? [...existing, ...questions] : questions;
fs.writeFileSync(outPath, JSON.stringify(result));

const byTopic: Record<string, number> = {};
const byDifficulty: Record<string, number> = {};
for (const q of questions) {
  byTopic[q.mathTopic] = (byTopic[q.mathTopic] ?? 0) + 1;
  byDifficulty[q.difficulty] = (byDifficulty[q.difficulty] ?? 0) + 1;
}
console.log(`seed ${seed}: generated ${questions.length}/${count} new questions -> ${outPath}`);
console.log("by topic:", byTopic);
console.log("by difficulty:", byDifficulty);
if (merge) console.log("Note: `prisma db seed` only bulk-inserts into an empty Question table; use the admin import for a live database.");
