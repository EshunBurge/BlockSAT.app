/** Property tests for lib/questions. Run: npm run questions:test */
import { generateQuestions, GENERATORS, MATH_TOPICS } from "../lib/questions/engine";
import type { Generator } from "../lib/questions/types";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — ${detail}`}`);
  if (!ok) failures++;
}

// 1. Bulk generation across many seeds: structure, uniqueness, and self-verification.
const perSeed = 2000;
let total = 0;
const seenPrompts = new Set<string>();
const byGenerator: Record<string, number> = {};
const byTopic: Record<string, number> = {};
const byDifficulty: Record<string, number> = {};
let structural = 0;
let dupPromptsAcrossSeeds = 0;
for (let seed = 1; seed <= 10; seed++) {
  const qs = generateQuestions({ count: perSeed, seed });
  total += qs.length;
  const local = new Set<string>();
  for (const q of qs) {
    const choices = [q.choiceA, q.choiceB, q.choiceC, q.choiceD];
    if (new Set(choices).size !== 4 || choices.some((c) => !c) || !"ABCD".includes(q.correct) || q.explanation.length < 10) structural++;
    if (local.has(q.prompt)) structural++;
    local.add(q.prompt);
    if (seenPrompts.has(q.prompt)) dupPromptsAcrossSeeds++;
    seenPrompts.add(q.prompt);
    const gen = q.tags.split(",")[0];
    byGenerator[gen] = (byGenerator[gen] ?? 0) + 1;
    byTopic[q.mathTopic] = (byTopic[q.mathTopic] ?? 0) + 1;
    byDifficulty[q.difficulty] = (byDifficulty[q.difficulty] ?? 0) + 1;
  }
}
check(`generated ${total} questions with no engine errors`, total === 10 * perSeed, `got ${total}`);
check("every question has 4 distinct non-empty choices, a valid key, and an explanation", structural === 0, `${structural} bad`);
check("every template produces questions", GENERATORS.every((g) => (byGenerator[g.id] ?? 0) > 0), JSON.stringify(byGenerator));
check("every math topic is covered", MATH_TOPICS.every((t) => (byTopic[t] ?? 0) > 0), JSON.stringify(byTopic));
check("all three difficulties appear", ["EASY", "MEDIUM", "HARD"].every((d) => (byDifficulty[d] ?? 0) > 100), JSON.stringify(byDifficulty));

// 2. Determinism.
const a = JSON.stringify(generateQuestions({ count: 300, seed: 99 }));
const b = JSON.stringify(generateQuestions({ count: 300, seed: 99 }));
const c = JSON.stringify(generateQuestions({ count: 300, seed: 100 }));
check("same seed gives identical output", a === b);
check("different seed gives different output", a !== c);

// 3. The exclusion list is honored.
const first = generateQuestions({ count: 200, seed: 5 });
const again = generateQuestions({ count: 200, seed: 5, exclude: new Set(first.map((q) => q.prompt)) });
check("exclude set prevents repeats", again.every((q) => !first.some((f) => f.prompt === q.prompt)));

// 4. Topic and difficulty filters.
const algebraHard = generateQuestions({ count: 200, seed: 7, topics: ["ALGEBRA"], levels: [8, 10] });
check("topic + level filters respected", algebraHard.length > 0 && algebraHard.every((q) => q.mathTopic === "ALGEBRA" && q.difficulty === "HARD"));

// 5. The engine refuses a template whose answer fails its independent check.
const broken: Generator = {
  id: "test.broken",
  topic: "ALGEBRA",
  levels: [1, 10],
  make: () => ({ prompt: "What is 2 + 2?", answer: "5", check: "4", traps: [], explanation: "x", tags: [] }),
};
let threw = false;
try {
  generateQuestions({ count: 1, seed: 1, generators: [broken] });
} catch {
  threw = true;
}
check("engine rejects an answer that fails verification", threw);

// 6. Spot-check the arithmetic of the correct key against the prompt for the simplest template family.
const linear = generateQuestions({ count: 500, seed: 11, topics: ["ALGEBRA"], levels: [1, 2] }).filter((q) => q.tags.startsWith("algebra.linear-equation"));
let linearBad = 0;
for (const q of linear) {
  const m = /^Solve for x: (-?\d+)x = (-?\d+)$/.exec(q.prompt);
  if (!m) continue;
  const key = [q.choiceA, q.choiceB, q.choiceC, q.choiceD]["ABCD".indexOf(q.correct)];
  if (Number(m[1]) * Number(key) !== Number(m[2])) linearBad++;
}
check(`independent re-solve of ${linear.length} one-step equations`, linearBad === 0, `${linearBad} wrong`);

console.log("\nper-template counts:", byGenerator);
console.log("cross-seed duplicate prompts (expected, seeds are independent):", dupPromptsAcrossSeeds);
console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
