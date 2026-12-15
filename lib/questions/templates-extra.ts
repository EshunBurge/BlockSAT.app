import type { Rng } from "./rng";
import type { Draft, Generator, Trap } from "./types";
import { frac, gcd, term } from "./format";

/** Keep only traps whose value could be computed. */
function safeTraps(list: Array<() => Trap>): Trap[] {
  const out: Trap[] = [];
  for (const make of list) {
    try {
      out.push(make());
    } catch {
      /* mistake isn't expressible for these numbers */
    }
  }
  return out;
}

const nonZero = (r: Rng, lo: number, hi: number) => {
  let v = 0;
  while (v === 0) v = r.int(lo, hi);
  return v;
};

// ---------------------------------------------------------------------------
// ALGEBRA
// ---------------------------------------------------------------------------

/** ax + b > c, solved for x. Dividing by a negative flips the sign: the classic slip. */
const inequality: Generator = {
  id: "algebra.inequality",
  topic: "ALGEBRA",
  levels: [2, 9],
  make(r, level): Draft {
    const x0 = nonZero(r, -(5 + level), 5 + level);
    const a = r.int(2, 3 + level) * (level >= 4 && r.chance(0.55) ? -1 : 1);
    const b = nonZero(r, -(4 + level), 4 + level);
    const c = a * x0 + b;
    const op = r.pick([">", "<"] as const);
    const flip = (o: string) => (o === ">" ? "<" : ">");
    const dir = a > 0 ? op : flip(op);
    const bad = flip(dir);
    const lhs = `${a}x ${term(b)}`;
    return {
      prompt: `Which inequality is equivalent to ${lhs} ${op} ${c}?`,
      answer: `x ${dir} ${x0}`,
      traps: safeTraps([
        () => ({ value: `x ${bad} ${x0}`, why: a < 0 ? "did not reverse the inequality when dividing by a negative number" : "reversed the inequality although the divisor was positive" }),
        () => ({ value: `x ${dir} ${-x0}`, why: "made a sign error on the final value" }),
        () => ({ value: `x ${bad} ${-x0}`, why: "made both a sign error and a direction error" }),
        () => ({ value: `x ${dir} ${frac(c + b, a)}`, why: `added ${b} instead of subtracting it` }),
      ]),
      explanation: `${b > 0 ? `Subtract ${b}` : `Add ${-b}`} on both sides: ${a}x ${op} ${c - b}. Divide by ${a}${a < 0 ? ", which is negative, so the inequality reverses" : ""}: x ${dir} ${x0}.`,
      tags: ["inequality", a < 0 ? "negative-divisor" : "linear"],
      check: (() => {
        const ok = (t: number) => (op === ">" ? a * t + b > c : a * t + b < c);
        let min = Infinity;
        let max = -Infinity;
        for (let t = -300; t <= 300; t++) {
          if (ok(t)) {
            min = Math.min(min, t);
            max = Math.max(max, t);
          }
        }
        if (max === 300) return `x > ${min - 1}`;
        if (min === -300) return `x < ${max + 1}`;
        return "NOT_HALF_LINE";
      })(),
    };
  },
};

/** Coefficient of x after expanding (ax + b)(cx + d). */
const expandCoefficient: Generator = {
  id: "algebra.expand-coefficient",
  topic: "ALGEBRA",
  levels: [3, 9],
  make(r, level): Draft {
    const big = 2 + Math.floor(level / 2);
    const a = nonZero(r, level >= 6 ? -big : 1, big);
    const c = nonZero(r, level >= 6 ? -big : 1, big);
    const b = nonZero(r, -(3 + level), 3 + level);
    const d = nonZero(r, -(3 + level), 3 + level);
    const ans = a * d + b * c;
    return {
      prompt: `When (${a}x ${term(b)})(${c}x ${term(d)}) is expanded and simplified, what is the coefficient of x?`,
      answer: String(ans),
      traps: safeTraps([
        () => ({ value: String(a * c + b * d), why: "added the first terms and the last terms instead of the cross products" }),
        () => ({ value: String(a * d), why: "forgot the second cross product" }),
        () => ({ value: String(a * d - b * c), why: "subtracted the cross products" }),
        () => ({ value: String(a * c), why: "reported the coefficient of x² instead" }),
      ]),
      explanation: `The x-terms come from the outer and inner products: ${a}x·${d} + ${b}·${c}x = ${a * d}x + ${b * c}x = ${ans}x.`,
      tags: ["expanding", "binomials"],
      check: (() => {
        const p = (x: number) => (a * x + b) * (c * x + d);
        return String((p(1) - p(-1)) / 2);
      })(),
    };
  },
};

// ---------------------------------------------------------------------------
// FUNCTIONS
// ---------------------------------------------------------------------------

/** y-intercept of the line through two integer points. */
const interceptFromPoints: Generator = {
  id: "functions.intercept",
  topic: "FUNCTIONS",
  levels: [3, 8],
  make(r, level): Draft {
    const m = nonZero(r, -(2 + Math.floor(level / 2)), 2 + Math.floor(level / 2));
    const b = nonZero(r, -(5 + level), 5 + level);
    const x1 = r.int(-4, 2);
    const x2 = x1 + r.int(1, 4);
    const y1 = m * x1 + b;
    const y2 = m * x2 + b;
    return {
      prompt: `A line passes through the points (${x1}, ${y1}) and (${x2}, ${y2}). What is the y-intercept of the line?`,
      answer: String(b),
      traps: safeTraps([
        () => ({ value: String(y1), why: "used the y-value of the first point as the intercept" }),
        () => ({ value: String(m), why: "gave the slope instead of the intercept" }),
        () => ({ value: String(-b), why: "made a sign error when solving for b" }),
        () => ({ value: String(y1 + m * x1), why: `added ${m}·${x1} instead of subtracting it` }),
      ]),
      explanation: `The slope is (${y2} - ${y1}) / (${x2} - ${x1}) = ${m}. Substitute (${x1}, ${y1}) into y = ${m}x + b: ${y1} = ${m * x1} + b, so b = ${b}.`,
      tags: ["slope-intercept", "two-points"],
      check: (() => {
        let slope: number | null = null;
        for (let t = -40; t <= 40; t++) if (t * (x2 - x1) === y2 - y1) slope = t;
        if (slope === null) return "NO_SLOPE";
        for (let t = -300; t <= 300; t++) if (slope * x1 + t === y1 && slope * x2 + t === y2) return String(t);
        return "NOT_FOUND";
      })(),
    };
  },
};

/** f(g(k)) or g(f(k)) for a linear f and a quadratic g. */
const composition: Generator = {
  id: "functions.composition",
  topic: "FUNCTIONS",
  levels: [4, 10],
  make(r, level): Draft {
    const a = nonZero(r, 1, 3);
    const b = nonZero(r, -4, 4);
    const c = r.int(1, level >= 7 ? 3 : 2);
    const d = nonZero(r, -5, 5);
    const k = nonZero(r, -3, 3);
    const f = (x: number) => a * x + b;
    const g = (x: number) => c * x * x + d;
    const fFirst = r.chance(0.5); // g(f(k)) when true
    const ans = fFirst ? g(f(k)) : f(g(k));
    const other = fFirst ? f(g(k)) : g(f(k));
    const fText = `f(x) = ${a}x ${term(b)}`;
    const gText = `g(x) = ${c}x² ${term(d)}`;
    return {
      prompt: `Let ${fText} and ${gText}. What is the value of ${fFirst ? "g(f" : "f(g"}(${k}))?`,
      answer: String(ans),
      traps: safeTraps([
        () => ({ value: String(other), why: "applied the two functions in the wrong order" }),
        () => ({ value: String(f(k) + g(k)), why: "added f and g instead of composing them" }),
        () => ({ value: String(f(k) * g(k)), why: "multiplied f and g instead of composing them" }),
        () => ({ value: String(fFirst ? c * f(k) + d : a * c * k * k + b + d), why: "skipped squaring or combined terms incorrectly" }),
      ]),
      explanation: fFirst
        ? `First f(${k}) = ${a}(${k}) ${term(b)} = ${f(k)}. Then g(${f(k)}) = ${c}(${f(k)})² ${term(d)} = ${ans}.`
        : `First g(${k}) = ${c}(${k})² ${term(d)} = ${g(k)}. Then f(${g(k)}) = ${a}(${g(k)}) ${term(b)} = ${ans}.`,
      tags: ["composition", "function-notation"],
      check: (() => {
        // Expand the composite as a polynomial and evaluate it at k.
        const val = fFirst ? c * a * a * k * k + 2 * c * a * b * k + c * b * b + d : a * c * k * k + a * d + b;
        return String(val);
      })(),
    };
  },
};

// ---------------------------------------------------------------------------
// ADVANCED MATH
// ---------------------------------------------------------------------------

/** Minimum value of x² + bx + c with an even b. */
const quadraticMinimum: Generator = {
  id: "advanced.quadratic-minimum",
  topic: "ADVANCED_MATH",
  levels: [5, 10],
  make(r, level): Draft {
    const h = nonZero(r, -(3 + level), 3 + level);
    const b = -2 * h;
    const c = r.int(-10 - level, 12 + level);
    const ans = c - h * h;
    return {
      prompt: `What is the minimum value of y = x² ${term(b)}x ${term(c)}?`,
      answer: String(ans),
      traps: safeTraps([
        () => ({ value: String(c), why: "used the y-intercept as the minimum" }),
        () => ({ value: String(c + h * h), why: "added h² instead of subtracting it" }),
        () => ({ value: String(h), why: "gave the x-coordinate of the vertex instead of the minimum value" }),
        () => ({ value: String(c - 2 * h * h), why: "subtracted h² twice" }),
      ]),
      explanation: `Complete the square: x² ${term(b)}x = (x ${term(-h)})² - ${h * h}, so y = (x ${term(-h)})² ${term(c - h * h)}. A square is never negative, so the minimum value is ${ans}.`,
      tags: ["vertex", "completing-the-square"],
      check: (() => {
        let min = Infinity;
        for (let t = -200; t <= 200; t++) min = Math.min(min, t * t + b * t + c);
        return String(min);
      })(),
    };
  },
};

/** Sum, product or positive difference of the solutions to x² - Sx + P = 0. */
const rootsRelations: Generator = {
  id: "advanced.roots-relations",
  topic: "ADVANCED_MATH",
  levels: [4, 8],
  make(r, level): Draft {
    const span = 3 + level;
    const p = nonZero(r, -span, span);
    let q = nonZero(r, -span, span);
    while (q === p) q = nonZero(r, -span, span);
    const S = p + q;
    const P = p * q;
    const what = r.pick(["sum", "product", "positive difference"] as const);
    const ans = what === "sum" ? S : what === "product" ? P : Math.abs(p - q);
    const eq = `x² ${term(-S)}x ${term(P)} = 0`;
    const alts: Record<typeof what, number[]> = {
      sum: [-S, P, Math.abs(p - q)],
      product: [-P, S, Math.abs(p - q)],
      "positive difference": [S, P, Math.abs(p - q) * 2],
    };
    const whys: Record<typeof what, string[]> = {
      sum: ["used the opposite sign", "gave the product instead", "gave the difference instead"],
      product: ["used the opposite sign", "gave the sum instead", "gave the difference instead"],
      "positive difference": ["gave the sum instead", "gave the product instead", "doubled the difference"],
    };
    return {
      prompt: `What is the ${what} of the solutions to ${eq}?`,
      answer: String(ans),
      traps: safeTraps(alts[what].map((v, i) => () => ({ value: String(v), why: whys[what][i] }))),
      explanation: `Factor: (x ${term(-p)})(x ${term(-q)}) = 0, so the solutions are ${p} and ${q}. Their ${what} is ${ans}.`,
      tags: ["roots", "factoring"],
      check: (() => {
        const roots: number[] = [];
        for (let t = -200; t <= 200; t++) if (t * t - S * t + P === 0) roots.push(t);
        if (roots.length !== 2) return "BAD_ROOTS";
        return String(what === "sum" ? roots[0] + roots[1] : what === "product" ? roots[0] * roots[1] : roots[1] - roots[0]);
      })(),
    };
  },
};

// ---------------------------------------------------------------------------
// GEOMETRY
// ---------------------------------------------------------------------------

/** Corresponding sides of similar triangles. */
const similarTriangles: Generator = {
  id: "geometry.similar-triangles",
  topic: "GEOMETRY",
  levels: [2, 6],
  make(r, level): Draft {
    const a = r.int(2, 4 + level);
    const b = r.int(2, 5 + level);
    const k = r.int(2, 3 + Math.floor(level / 2));
    const c = a * k;
    const ans = b * k;
    return {
      prompt: `Triangle ABC is similar to triangle DEF, with AB corresponding to DE and BC corresponding to EF. If AB = ${a}, BC = ${b} and DE = ${c}, what is the length of EF?`,
      answer: String(ans),
      traps: safeTraps([
        () => ({ value: String(b + (c - a)), why: "added the same amount to both sides instead of multiplying by the scale factor" }),
        () => ({ value: String(b * c), why: "multiplied the two given lengths" }),
        () => ({ value: String(c + b), why: "added the lengths" }),
        () => ({ value: String(k), why: "gave the scale factor instead of the side length" }),
      ]),
      explanation: `Similar triangles have proportional sides. The scale factor is DE / AB = ${c} / ${a} = ${k}, so EF = ${b} × ${k} = ${ans}.`,
      tags: ["similarity", "proportion"],
      check: (() => {
        for (let t = 1; t <= 5000; t++) if (t * a === b * c) return String(t);
        return "NOT_FOUND";
      })(),
    };
  },
};

/** Volume of a cylinder or cone, answered in terms of π. */
const volume: Generator = {
  id: "geometry.volume",
  topic: "GEOMETRY",
  levels: [3, 8],
  make(r, level): Draft {
    const cone = level >= 5 && r.chance(0.6);
    const rad = r.int(2, 3 + Math.floor(level / 2));
    const h = cone ? 3 * r.int(1, 2 + Math.floor(level / 3)) : r.int(2, 4 + level);
    const ans = cone ? (rad * rad * h) / 3 : rad * rad * h;
    return {
      prompt: `A right circular ${cone ? "cone" : "cylinder"} has a base radius of ${rad} and a height of ${h}. What is its volume?`,
      answer: `${ans}π`,
      traps: safeTraps([
        () => ({ value: `${cone ? rad * rad * h : rad * rad * h * 3}π`, why: cone ? "forgot the factor of 1/3 for a cone" : "used the cone formula's factor incorrectly" }),
        () => ({ value: `${cone ? (rad * h) / 3 : rad * h}π`, why: "forgot to square the radius" }),
        () => ({ value: `${2 * rad * h}π`, why: "used 2πrh, the side-area formula, instead of the volume formula" }),
        () => ({ value: `${(rad * 2) * (rad * 2) * h / (cone ? 3 : 1)}π`, why: "used the diameter in place of the radius" }),
      ]),
      explanation: `The base area is π(${rad})² = ${rad * rad}π. ${cone ? `A cone's volume is one third of base × height: (1/3)(${rad * rad}π)(${h}) = ${ans}π.` : `A cylinder's volume is base × height: ${rad * rad}π × ${h} = ${ans}π.`}`,
      tags: [cone ? "cone" : "cylinder", "volume"],
      check: (() => {
        let layers = 0;
        for (let i = 0; i < h; i++) layers += rad * rad; // stack h layers of base area r²
        return `${cone ? layers / 3 : layers}π`;
      })(),
    };
  },
};

// ---------------------------------------------------------------------------
// DATA ANALYSIS
// ---------------------------------------------------------------------------

const BAG_COLORS = ["red", "blue", "green", "yellow", "white"];

/** Probability from a bag of marbles: one draw, or two without replacement. */
const probability: Generator = {
  id: "data.probability",
  topic: "DATA_ANALYSIS",
  levels: [2, 9],
  make(r, level): Draft {
    const colors = r.shuffle(BAG_COLORS).slice(0, 3);
    const counts = colors.map(() => r.int(2, 3 + Math.ceil(level / 2)));
    const total = counts.reduce((x, y) => x + y, 0);
    const bag = colors.flatMap((c, i) => Array(counts[i]).fill(c) as string[]);
    const desc = colors.map((c, i) => `${counts[i]} ${c}`).join(", ");
    if (level < 5) {
      const ans = frac(total - counts[0], total);
      return {
        prompt: `A bag holds ${desc} marbles. One marble is chosen at random. What is the probability that it is not ${colors[0]}?`,
        answer: ans,
        traps: safeTraps([
          () => ({ value: frac(counts[0], total), why: `gave the probability of ${colors[0]} instead of not ${colors[0]}` }),
          () => ({ value: frac(total - counts[0], counts[0]), why: "wrote the odds against rather than the probability" }),
          () => ({ value: frac(total - counts[0], total + 1), why: "used the wrong total" }),
          () => ({ value: frac(counts[1], total), why: "counted only one of the other colors" }),
        ]),
        explanation: `There are ${total} marbles and ${total - counts[0]} are not ${colors[0]}, so the probability is ${total - counts[0]}/${total}${ans !== `${total - counts[0]}/${total}` ? ` = ${ans}` : ""}.`,
        tags: ["probability", "complement"],
        check: (() => {
          let hits = 0;
          for (const m of bag) if (m !== colors[0]) hits++;
          return frac(hits, bag.length);
        })(),
      };
    }
    const ans = frac(counts[0] * counts[1], total * (total - 1));
    return {
      prompt: `A bag holds ${desc} marbles. Two marbles are drawn one after the other without replacement. What is the probability that the first is ${colors[0]} and the second is ${colors[1]}?`,
      answer: ans,
      traps: safeTraps([
        () => ({ value: frac(counts[0] * counts[1], total * total), why: "treated the draws as if the first marble were put back" }),
        () => ({ value: frac(counts[0] + counts[1], total), why: "added the probabilities instead of multiplying" }),
        () => ({ value: frac(counts[1], total - 1), why: "gave only the probability of the second draw" }),
        () => ({ value: frac(2 * counts[0] * counts[1], total * (total - 1)), why: "counted both orders of the colors" }),
      ]),
      explanation: `P(first ${colors[0]}) = ${counts[0]}/${total}. With one marble gone, P(second ${colors[1]}) = ${counts[1]}/${total - 1}. Multiply: ${ans}.`,
      tags: ["probability", "without-replacement"],
      check: (() => {
        let hits = 0;
        let all = 0;
        for (let i = 0; i < bag.length; i++)
          for (let j = 0; j < bag.length; j++) {
            if (i === j) continue;
            all++;
            if (bag[i] === colors[0] && bag[j] === colors[1]) hits++;
          }
        return frac(hits, all);
      })(),
    };
  },
};

/** Mean from a frequency table, chosen so the mean is a whole number. */
const frequencyMean: Generator = {
  id: "data.frequency-mean",
  topic: "DATA_ANALYSIS",
  levels: [3, 8],
  make(r, level): Draft {
    for (let attempt = 0; attempt < 300; attempt++) {
      const n = r.int(3, 4 + Math.floor(level / 3));
      const start = r.int(0, 3);
      const values = Array.from({ length: n }, (_, i) => start + i * r.int(1, 2));
      const freq = values.map(() => r.int(1, 3 + level));
      const data = values.flatMap((v, i) => Array(freq[i]).fill(v) as number[]);
      const sum = data.reduce((x, y) => x + y, 0);
      if (sum % data.length !== 0) continue;
      const mean = sum / data.length;
      const plain = values.reduce((x, y) => x + y, 0) / values.length;
      if (Number.isInteger(plain) && plain === mean) continue; // keep the "ignored the frequencies" trap meaningful
      const mode = values[freq.indexOf(Math.max(...freq))];
      const rows = values.map((v, i) => `${v} → ${freq[i]}`).join("; ");
      return {
        prompt: `A teacher recorded how many books each student read (books → number of students): ${rows}. What is the mean number of books read per student?`,
        answer: String(mean),
        traps: safeTraps([
          () => ({ value: String(Math.round(plain)), why: "averaged the values and ignored how many students chose each" }),
          () => ({ value: String(sum), why: "gave the total number of books instead of the mean" }),
          () => ({ value: String(mode), why: "gave the most common value instead of the mean" }),
          () => ({ value: String(data.length), why: "gave the number of students" }),
        ]),
        explanation: `Total books = ${values.map((v, i) => `${v}×${freq[i]}`).join(" + ")} = ${sum}. Students = ${freq.join(" + ")} = ${data.length}. Mean = ${sum} / ${data.length} = ${mean}.`,
        tags: ["mean", "frequency-table"],
        check: String(data.reduce((x, y) => x + y, 0) / data.length),
      };
    }
    throw new Error("no whole-number mean found");
  },
};

// ---------------------------------------------------------------------------
// WORD PROBLEMS
// ---------------------------------------------------------------------------

const WORKERS = [
  { a: "Pipe A", b: "Pipe B", does: "fill a tank" },
  { a: "Maya", b: "Dev", does: "paint a fence" },
  { a: "One printer", b: "a second printer", does: "print a catalog run" },
  { a: "Nia", b: "Omar", does: "stuff all the envelopes for a mailing" },
];
const WORK_PAIRS: Array<[number, number]> = [[6, 12], [10, 15], [12, 24], [15, 30], [20, 30], [12, 36], [20, 60], [8, 24], [18, 36], [30, 60]];

/** Combined work rate: 1/a + 1/b = 1/t. */
const workRate: Generator = {
  id: "word.work-rate",
  topic: "WORD_PROBLEMS",
  levels: [4, 9],
  make(r, level): Draft {
    const [a0, b0] = r.pick(WORK_PAIRS);
    const m = level >= 7 ? r.int(1, 2) : 1;
    const a = a0 * m;
    const b = b0 * m;
    const w = r.pick(WORKERS);
    const ans = (a * b) / (a + b);
    return {
      prompt: `Working alone, ${w.a} can ${w.does} in ${a} hours, and ${w.b} can do the same job alone in ${b} hours. Working together at these rates, how many hours will the job take?`,
      answer: String(ans),
      traps: safeTraps([
        () => {
          if ((a + b) % 2) throw 0;
          return { value: String((a + b) / 2), why: "averaged the two times instead of adding the rates" };
        },
        () => ({ value: String(a + b), why: "added the two times" }),
        () => ({ value: String(Math.abs(b - a)), why: "subtracted the two times" }),
        () => ({ value: String(Math.min(a, b)), why: "assumed the faster worker finishes alone" }),
      ]),
      explanation: `In one hour they finish 1/${a} + 1/${b} = ${a + b}/${a * b} of the job, so the whole job takes ${a * b}/${a + b} = ${ans} hours.`,
      tags: ["rates", "work"],
      check: (() => {
        for (let t = 1; t <= a * b; t++) if (t * (a + b) === a * b) return String(t);
        return "NOT_FOUND";
      })(),
    };
  },
};

/** Simple interest earned, or compound balance at 10%. */
const interest: Generator = {
  id: "word.interest",
  topic: "WORD_PROBLEMS",
  levels: [3, 10],
  make(r, level): Draft {
    if (level <= 6) {
      const P = 100 * r.int(2, 25);
      const rate = r.pick([2, 3, 4, 5, 6, 8, 10]);
      const t = r.int(2, 8);
      const ans = (P * rate * t) / 100;
      return {
        prompt: `A deposit of $${P} earns ${rate}% simple interest per year. How many dollars of interest will it have earned after ${t} years?`,
        answer: String(ans),
        traps: safeTraps([
          () => ({ value: String((P * rate) / 100), why: "counted only one year of interest" }),
          () => ({ value: String(ans + P), why: "included the original deposit in the interest" }),
          () => ({ value: String((P * rate * t) / 10), why: "moved the decimal point the wrong way" }),
          () => ({ value: String(rate * t), why: "multiplied the rate by the years and forgot the deposit" }),
        ]),
        explanation: `Simple interest = principal × rate × time = ${P} × ${rate / 100} × ${t} = ${ans}.`,
        tags: ["simple-interest", "percent"],
        check: (() => {
          let total = 0;
          for (let y = 0; y < t; y++) total += (P * rate) / 100;
          return String(total);
        })(),
      };
    }
    const t = r.pick([2, 3]);
    const P = 10 ** t * r.int(1, 6);
    let bal = P;
    for (let y = 0; y < t; y++) bal += bal / 10;
    return {
      prompt: `A savings account pays 10% interest, compounded annually. If $${P} is deposited and nothing else is added, what will the balance be, in dollars, after ${t} years?`,
      answer: String(bal),
      traps: safeTraps([
        () => ({ value: String(P + (P * t) / 10), why: "used simple interest instead of compounding" }),
        () => ({ value: String(bal - P), why: "gave the interest earned rather than the balance" }),
        () => ({ value: String((bal * 10) / 11), why: "compounded one year too few" }),
        () => ({ value: String(P * 2), why: "assumed the money doubles" }),
      ]),
      explanation: `Each year the balance is multiplied by 1.10. After ${t} years: ${P} × 1.10^${t} = ${bal}.`,
      tags: ["compound-interest", "exponential-growth"],
      check: (() => {
        let b = P * 10 ** t; // scale so every step stays an integer
        for (let y = 0; y < t; y++) b = (b * 11) / 10;
        return String(b / 10 ** t);
      })(),
    };
  },
};

export const EXTRA_GENERATORS: Generator[] = [
  inequality,
  expandCoefficient,
  interceptFromPoints,
  composition,
  quadraticMinimum,
  rootsRelations,
  similarTriangles,
  volume,
  probability,
  frequencyMean,
  workRate,
  interest,
];

void gcd;
