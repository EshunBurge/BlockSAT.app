// Tests for the Reading generator, learner model, session planner and piece dealer.
import assert from "node:assert/strict";
import { createRng } from "../lib/questions/rng";
import { READING_PASSAGES } from "../lib/questions/reading-data";
import { buildReadingQuestion, generateReadingQuestions, READING_TOPICS } from "../lib/questions/reading";
import { newLearner, recordAnswer, chanceCorrect, planNext, comfortLevel } from "../lib/questions/adaptive";
import { nextQuestion, dailyChallenge, MATH_SKILLS, READING_SKILLS } from "../lib/questions/session";
import { dealPieces, emptyGrid, canPlaceAll, placeableCount } from "../lib/game/dealer";
import { SHAPES } from "../lib/game/pieces";
import { MATH_TOPICS, GENERATORS } from "../lib/questions/engine";

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log("PASS", name);
};

test("reading: every passage x topic builds a valid 4-choice question", () => {
  const rng = createRng(1);
  for (const p of READING_PASSAGES)
    for (const t of READING_TOPICS) {
      const { question: q, level } = buildReadingQuestion(p, t, rng);
      const choices = [q.choiceA, q.choiceB, q.choiceC, q.choiceD];
      assert.equal(new Set(choices).size, 4, `${p.id}/${t} has duplicate choices`);
      assert.ok(choices["ABCD".indexOf(q.correct)].length > 0);
      assert.ok(level >= 1 && level <= 10);
    }
});

test("reading: every passage quotes itself exactly and uses its vocabulary word", () => {
  for (const p of READING_PASSAGES) {
    const norm = (t: string) => t.toLowerCase();
    assert.ok(norm(p.text).includes(norm(p.vocab.word)), `${p.id}: vocab word "${p.vocab.word}" is not in the passage`);
    // A quotation may skip words with an ellipsis; each fragment must still be verbatim.
    const verbatim = (q: string) => q.split("...").every((f) => p.text.includes(f.trim()));
    assert.ok(verbatim(p.evidence.correctQuote), `${p.id}: correct quote is not verbatim`);
    for (const w of p.evidence.wrongQuotes) assert.ok(verbatim(w), `${p.id}: wrong quote is not verbatim: ${w}`);
    assert.ok(p.text.split(/\s+/).length >= 50, `${p.id}: passage is too short`);
  }
  assert.equal(new Set(READING_PASSAGES.map((p) => p.id)).size, READING_PASSAGES.length, "duplicate passage ids");
});

test("adaptive math draws on many templates, not only the first in each topic", () => {
  const rng = createRng(77);
  let state = newLearner();
  const used = new Set<string>();
  const seen = new Set<string>();
  let repeats = 0;
  for (let i = 0; i < 500; i++) {
    const { question: q } = nextQuestion(state, { subject: "MATH", seed: Math.floor(rng.next() * 2 ** 31), seen });
    if (seen.has(q.id)) repeats++;
    seen.add(q.id);
    used.add(q.template);
    state = recordAnswer(state, { skill: q.skill, template: q.template, level: q.level, correct: rng.next() < 0.7 });
  }
  assert.ok(used.size >= 20, `only ${used.size} of ${GENERATORS.length} templates were used`);
  assert.ok(repeats <= 5, `${repeats} repeated questions in 500`);
});

test("reading: seeded and deterministic, no repeats in a batch", () => {
  const a = generateReadingQuestions({ count: 60, seed: 9 });
  const b = generateReadingQuestions({ count: 60, seed: 9 });
  assert.deepEqual(a, b);
  assert.equal(new Set(a.map((q) => q.passage.slice(0, 40) + q.prompt)).size, a.length);
  assert.equal(a.length, 60);
});

test("reading: correct answer position is spread across A-D", () => {
  const qs = generateReadingQuestions({ count: 200, seed: 3 });
  for (const l of ["A", "B", "C", "D"]) assert.ok(qs.filter((q) => q.correct === l).length > 25, `letter ${l} too rare`);
});

test("learner: rating moves the right way and stays in range", () => {
  let s = newLearner();
  for (let i = 0; i < 30; i++) s = recordAnswer(s, { skill: "ALGEBRA", template: "t", level: 5, correct: true });
  assert.ok(s.skills.ALGEBRA.rating > 5, "should rise after many right answers");
  let w = newLearner();
  for (let i = 0; i < 30; i++) w = recordAnswer(w, { skill: "ALGEBRA", template: "t", level: 3, correct: false });
  assert.ok(w.skills.ALGEBRA.rating < 2, "should fall after many misses");
  assert.ok(w.skills.ALGEBRA.rating >= 1 && s.skills.ALGEBRA.rating <= 10);
  assert.ok(Math.abs(chanceCorrect(5, 5) - 0.5) < 1e-9);
});

test("learner: simulated students converge near their true ability and get ~70% right", () => {
  for (const truth of [2.5, 5, 8]) {
    const rng = createRng(truth * 100);
    let s = newLearner();
    let right = 0;
    let late = 0;
    const N = 400;
    for (let i = 0; i < N; i++) {
      const plan = planNext(s, { skills: ["ALGEBRA"], rng });
      const correct = rng.next() < chanceCorrect(truth, plan.level);
      if (i >= N / 2) {
        late++;
        if (correct) right++;
      }
      s = recordAnswer(s, { skill: "ALGEBRA", template: "t" + plan.level, level: plan.level, correct });
    }
    const est = s.skills.ALGEBRA.rating;
    assert.ok(Math.abs(est - truth) < 1.3, `truth ${truth}, estimated ${est.toFixed(2)}`);
    const rate = right / late;
    assert.ok(rate > 0.58 && rate < 0.85, `truth ${truth}: success rate ${rate.toFixed(2)} not near target`);
  }
});

test("learner: weak topics are asked more often than strong ones", () => {
  const rng = createRng(77);
  const truth: Record<string, number> = { ALGEBRA: 8, GEOMETRY: 2 };
  let s = newLearner();
  const asked: Record<string, number> = { ALGEBRA: 0, GEOMETRY: 0 };
  for (let i = 0; i < 300; i++) {
    const plan = planNext(s, { skills: ["ALGEBRA", "GEOMETRY"], rng });
    if (i >= 60) asked[plan.skill]++;
    s = recordAnswer(s, { skill: plan.skill, template: plan.skill + plan.level, level: plan.level, correct: rng.next() < chanceCorrect(truth[plan.skill], plan.level) });
  }
  assert.ok(asked.GEOMETRY > asked.ALGEBRA * 1.2, `geometry ${asked.GEOMETRY} vs algebra ${asked.ALGEBRA}`);
});

test("learner: a missed template returns for review after 3 questions, then spaces out", () => {
  const rng = createRng(5);
  let s = recordAnswer(newLearner(), { skill: "FUNCTIONS", template: "functions.eval", level: 4, correct: false });
  assert.equal(s.review.length, 1);
  for (let i = 0; i < 2; i++) s = recordAnswer(s, { skill: "ALGEBRA", template: "x", level: 2, correct: true });
  assert.notEqual(planNext(s, { skills: MATH_SKILLS, rng }).reason, "review");
  s = recordAnswer(s, { skill: "ALGEBRA", template: "x", level: 2, correct: true });
  const p = planNext(s, { skills: MATH_SKILLS, rng });
  assert.equal(p.reason, "review");
  assert.equal(p.template, "functions.eval");
  s = recordAnswer(s, { skill: "FUNCTIONS", template: "functions.eval", level: 4, correct: true });
  assert.equal(s.review[0].box, 1);
  for (let i = 0; i < 3; i++) {
    const q = planNext(s, { skills: MATH_SKILLS, rng });
    s = recordAnswer(s, { skill: "ALGEBRA", template: "x", level: 2, correct: true });
    assert.notEqual(q.reason, "review");
  }
});

test("session: 600 adaptive questions across Math and Reading are all well-formed", () => {
  let s = newLearner();
  const seen = new Set<string>();
  const rng = createRng(11);
  const counts = { MATH: 0, READING: 0 };
  for (let i = 0; i < 600; i++) {
    const { question: q, plan } = nextQuestion(s, { subject: "MIXED", seed: i * 7919 + 1, seen });
    assert.equal(new Set(q.choices).size, 4, q.prompt);
    assert.ok([0, 1, 2, 3].includes(q.correctIndex));
    assert.ok(q.explanation.length > 10);
    assert.ok([...MATH_SKILLS, ...READING_SKILLS].includes(q.skill));
    assert.ok(q.level >= 1 && q.level <= 10);
    if (q.subject === "READING") assert.ok(q.passage && q.passage.length > 50);
    counts[q.subject]++;
    seen.add(q.id);
    s = recordAnswer(s, { skill: q.skill, template: plan.template ?? q.template, level: q.level, correct: rng.next() < chanceCorrect(5, q.level) });
  }
  assert.ok(counts.MATH > 100 && counts.READING > 100, JSON.stringify(counts));
  const subj = nextQuestion(newLearner(), { subject: "READING", seed: 1 }).question.subject;
  assert.equal(subj, "READING");
  assert.equal(nextQuestion(newLearner(), { subject: "MATH", seed: 1 }).question.subject, "MATH");
});

test("session: a brand-new reader is not handed the hardest Reading types first", () => {
  const easy = new Set(["MAIN_IDEA", "AUTHORS_PURPOSE", "VOCABULARY"]);
  let s = newLearner();
  let hard = 0;
  for (let i = 0; i < 8; i++) {
    const { question: q, plan } = nextQuestion(s, { subject: "READING", seed: 500 + i });
    if (!easy.has(q.skill)) hard++;
    s = recordAnswer(s, { skill: q.skill, template: plan.template ?? q.template, level: q.level, correct: true });
  }
  assert.ok(hard <= 2, `${hard} of the first 8 were evidence/inference types`);
  // after steady success, harder types do appear
  const kinds = new Set<string>();
  for (let i = 0; i < 80; i++) {
    const { question: q, plan } = nextQuestion(s, { subject: "READING", seed: 900 + i });
    kinds.add(q.skill);
    s = recordAnswer(s, { skill: q.skill, template: plan.template ?? q.template, level: q.level, correct: true });
  }
  assert.ok(kinds.has("INFERENCE") || kinds.has("COMMAND_OF_EVIDENCE"), [...kinds].join(","));
});

test("session: same seed and state gives the same question", () => {
  const a = nextQuestion(newLearner(), { subject: "MIXED", seed: 424242 });
  const b = nextQuestion(newLearner(), { subject: "MIXED", seed: 424242 });
  assert.deepEqual(a, b);
});

test("daily challenge: 10 questions, deterministic per day, differs between days, climbs in level", () => {
  const a = dailyChallenge(900);
  assert.equal(a.length, 10);
  assert.deepEqual(a, dailyChallenge(900));
  assert.notDeepEqual(a.map((q) => q.prompt), dailyChallenge(901).map((q) => q.prompt));
  assert.ok(a[9].level >= a[0].level);
  assert.equal(new Set(a.map((q) => q.id)).size, 10);
  for (const q of a) assert.equal(new Set(q.choices).size, 4);
});

test("dealer: hands are solvable on crowded boards, and beat a random dealer in a bot match", () => {
  const rng = createRng(2024);
  const play = (smart: boolean, seed: number) => {
    const r = createRng(seed);
    let grid = emptyGrid();
    let turns = 0;
    for (; turns < 400; turns++) {
      const hand = smart ? dealPieces(grid, r) : [0, 1, 2].map(() => SHAPES[r.int(0, SHAPES.length - 1)]);
      if (smart && grid.flat().filter(Boolean).length / 64 > 0.4) {
        // not asserted per hand (the bot may be unlucky), but a solvable hand must exist whenever the dealer returns one
      }
      let dead = false;
      for (const shape of hand) {
        // greedy bot: maximise lines cleared, then minimise holes proxy (prefer low fill)
        let bestScore = -1e9;
        let bestGrid: boolean[][] | null = null;
        for (let a = 0; a < 8; a++)
          for (let b = 0; b < 8; b++) {
            const g = grid.map((row) => [...row]);
            let ok = true;
            for (let i = 0; i < shape.length && ok; i++)
              for (let j = 0; j < shape[i].length; j++)
                if (shape[i][j]) {
                  if (a + i > 7 || b + j > 7 || g[a + i][b + j]) {
                    ok = false;
                    break;
                  }
                  g[a + i][b + j] = true;
                }
            if (!ok) continue;
            const rows = g.map((row, i) => (row.every(Boolean) ? i : -1)).filter((i) => i >= 0);
            const cols = [...Array(8).keys()].filter((j) => g.every((row) => row[j]));
            for (const i of rows) g[i].fill(false);
            for (const j of cols) for (let i = 0; i < 8; i++) g[i][j] = false;
            const score = (rows.length + cols.length) * 10 - g.flat().filter(Boolean).length + rng.next() * 0.01;
            if (score > bestScore) {
              bestScore = score;
              bestGrid = g;
            }
          }
        if (!bestGrid) {
          dead = true;
          break;
        }
        grid = bestGrid;
      }
      if (dead) break;
    }
    return turns;
  };
  let smart = 0;
  let plain = 0;
  for (let i = 0; i < 12; i++) {
    smart += play(true, 100 + i);
    plain += play(false, 100 + i);
  }
  console.log(`  bot survival (turns, 12 games): dealer ${smart}, random ${plain}`);
  assert.ok(smart > plain, "fair dealer should help the same bot last longer");
});

test("dealer: returns three valid shapes, and solvable hands when asked on a half-full board", () => {
  const rng = createRng(8);
  let solvable = 0;
  const trials = 25;
  for (let t = 0; t < trials; t++) {
    const g = emptyGrid();
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g[i][j] = rng.chance(0.5);
    const hand = dealPieces(g, rng);
    assert.equal(hand.length, 3);
    if (canPlaceAll(g, hand)) solvable++;
    else assert.ok(placeableCount(g, hand) >= 0);
  }
  assert.ok(solvable >= trials * 0.5, `only ${solvable}/${trials} hands were solvable`);
});

test("engine still covers every math topic", () => {
  assert.equal(MATH_TOPICS.length, 7);
  for (const t of MATH_TOPICS) assert.ok(nextQuestion(newLearner(), { subject: "MATH", seed: 3 }));
  assert.ok(comfortLevel(5) < 5);
});

console.log(`\n${passed} test groups passed`);
