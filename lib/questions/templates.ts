import type { Rng } from "./rng";
import type { Draft, Generator, Trap } from "./types";
import { frac, gcd, term } from "./format";
import { EXTRA_GENERATORS } from "./templates-extra";

/** Wrap negatives in parentheses for display inside arithmetic: 5 -> "5", -5 -> "(-5)". */
const paren = (n: number) => (n < 0 ? `(${n})` : String(n));

/** Keep only traps whose value could be computed (skips zero-denominator mistakes). */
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

// ---------------------------------------------------------------------------
// ALGEBRA
// ---------------------------------------------------------------------------

/** a(x + b) + c = dx + e, with the shape growing from `ax = e` up to full distribution. */
const linearEquation: Generator = {
  id: "algebra.linear-equation",
  topic: "ALGEBRA",
  levels: [1, 10],
  make(r: Rng, level: number): Draft {
    const span = 4 + level * 2;
    const x = r.int(-span, span);
    const a = r.int(2, 4 + level) * (level >= 6 && r.chance(0.4) ? -1 : 1);
    const hasB = level >= 8;
    const hasC = level >= 3;
    const hasD = level >= 5;
    const b = hasB ? r.int(1, 9) * r.sign() : 0;
    const c = hasC ? r.int(1, 5 + level) * r.sign() : 0;
    let d = 0;
    if (hasD) {
      do d = r.int(1, 3 + level) * (r.chance(0.3) ? -1 : 1);
      while (d === a);
    }
    const e = a * (x + b) + c - d * x;

    const lhsCore = b !== 0 ? `${a}(x ${term(b)})` : `${a}x`;
    const lhs = c !== 0 ? `${lhsCore} ${term(c)}` : lhsCore;
    const rhs = d !== 0 ? (e !== 0 ? `${d}x ${term(e)}` : `${d}x`) : `${e}`;

    const steps: string[] = [];
    if (b !== 0) steps.push(`Distribute: ${a}x ${term(a * b)}${c !== 0 ? ` ${term(c)}` : ""} = ${rhs}.`);
    const constant = c + a * b;
    if (d !== 0) steps.push(`Move the x-terms to one side: ${a - d}x ${term(constant)} = ${e}.`);
    steps.push(`Isolate x: ${a - d}x = ${e - constant}, so x = ${x}.`);

    return {
      prompt: `Solve for x: ${lhs} = ${rhs}`,
      answer: String(x),
      traps: safeTraps([
        () => {
          if (b === 0) throw 0;
          return { value: frac(e - c, a - d), why: `forgot to multiply ${b} by ${a} when distributing` };
        },
        () => {
          if (c === 0) throw 0;
          return { value: frac(e + c - a * b, a - d), why: `moved ${c} across the equals sign without changing its sign` };
        },
        () => {
          if (d === 0) throw 0;
          return { value: frac(e - c - a * b, a + d), why: "added the x-terms instead of subtracting them" };
        },
        () => ({ value: String(-x), why: "dropped a negative sign" }),
        () => ({ value: frac(e - c - a * b, a), why: "divided by the left-side coefficient only" }),
      ]),
      explanation: steps.join(" "),
      tags: ["linear-equation", level >= 8 ? "distribution" : "equation"],
      check: (() => {
        const hits: number[] = [];
        for (let t = -400; t <= 400; t++) if (a * (t + b) + c === d * t + e) hits.push(t);
        return hits.length === 1 ? String(hits[0]) : "NO_UNIQUE_SOLUTION";
      })(),
    };
  },
};

/** Two linear equations, asked for x, y, or x + y. */
const linearSystem: Generator = {
  id: "algebra.system",
  topic: "ALGEBRA",
  levels: [2, 10],
  make(r, level) {
    const x = r.int(-9, 9);
    const y = r.int(-9, 9);
    let a1 = 1, b1 = 1, a2 = 1, b2 = -1;
    if (level >= 5) {
      do {
        a1 = r.int(1, 5); b1 = r.int(1, 5) * r.sign();
        a2 = r.int(1, 5); b2 = r.int(1, 5) * r.sign();
      } while (a1 * b2 - a2 * b1 === 0);
    }
    const c1 = a1 * x + b1 * y;
    const c2 = a2 * x + b2 * y;
    const ask = level >= 8 ? "x + y" : r.pick(["x", "y"] as const);
    const coef = (n: number) => (n === 1 ? "" : String(n));
    const eq = (a: number, b: number, c: number) => `${coef(a)}x ${b < 0 ? "-" : "+"} ${coef(Math.abs(b))}y = ${c}`;
    const answerValue = ask === "x" ? x : ask === "y" ? y : x + y;

    const det = a1 * b2 - a2 * b1;
    const found: number[] = [];
    for (let tx = -30; tx <= 30; tx++)
      for (let ty = -30; ty <= 30; ty++)
        if (a1 * tx + b1 * ty === c1 && a2 * tx + b2 * ty === c2) found.push(ask === "x" ? tx : ask === "y" ? ty : tx + ty);

    return {
      prompt: `If ${eq(a1, b1, c1)} and ${eq(a2, b2, c2)}, what is the value of ${ask}?`,
      answer: String(answerValue),
      traps: safeTraps([
        () => ({ value: String(ask === "x" ? y : x), why: "solved for the other variable" }),
        () => ({ value: String(x + y), why: ask === "x + y" ? "added with a sign error" : "added the two variables" }),
        () => ({ value: String(-answerValue), why: "dropped a negative sign" }),
        () => ({ value: String(ask === "y" ? c2 : c1), why: "read a right-hand side as the answer" }),
      ]),
      explanation: `Solve the system (determinant ${det}). Eliminate one variable, then substitute: x = ${x}, y = ${y}, so ${ask} = ${answerValue}.`,
      tags: ["system-of-equations"],
      check: found.length === 1 ? String(found[0]) : "NO_UNIQUE_SOLUTION",
    };
  },
};

// ---------------------------------------------------------------------------
// FUNCTIONS
// ---------------------------------------------------------------------------

const slope: Generator = {
  id: "functions.slope",
  topic: "FUNCTIONS",
  levels: [1, 6],
  make(r, level) {
    const x1 = r.int(-6, 6);
    const y1 = r.int(-8, 8);
    const dx = r.int(1, 2 + Math.ceil(level / 2)) * r.sign();
    const dy = r.int(1, 3 + level) * r.sign();
    const x2 = x1 + dx;
    const y2 = y1 + dy;
    const ans = frac(dy, dx);
    const [p, q] = ans.includes("/") ? ans.split("/").map(Number) : [Number(ans), 1];

    return {
      prompt: `A line in the xy-plane passes through the points (${x1}, ${y1}) and (${x2}, ${y2}). What is the slope of the line?`,
      answer: ans,
      traps: safeTraps([
        () => ({ value: frac(dx, dy), why: "found run over rise instead of rise over run" }),
        () => ({ value: frac(-dy, dx), why: "subtracted the coordinates in different orders" }),
        () => ({ value: frac(y1 + y2, x1 + x2), why: "added the coordinates instead of subtracting" }),
        () => ({ value: frac(-dx, dy), why: "inverted the slope and flipped its sign" }),
      ]),
      explanation: `Slope = (y₂ − y₁)/(x₂ − x₁) = (${paren(y2)} − ${paren(y1)})/(${paren(x2)} − ${paren(x1)}) = ${dy}/${dx}${`${dy}/${dx}` === ans ? "" : ` = ${ans}`}.`,
      tags: ["slope", "linear-function"],
      // A slope m = p/q must satisfy q·(y2 − y1) = p·(x2 − x1) for the two points.
      check: q * (y2 - y1) === p * (x2 - x1) ? ans : "SLOPE_MISMATCH",
    };
  },
};

const evaluateFunction: Generator = {
  id: "functions.evaluate",
  topic: "FUNCTIONS",
  levels: [1, 10],
  make(r, level) {
    const quadratic = level >= 5;
    const a = r.int(1, 3 + Math.floor(level / 2)) * (quadratic && r.chance(0.35) ? -1 : 1);
    const b = r.int(-9, 9);
    const c = r.int(-12, 12);
    const k = level >= 7 ? -r.int(1, 6) : r.int(-5, 6) || 2;
    if (!quadratic) {
      const ans = a * k + b;
      return {
        prompt: `The function f is defined by f(x) = ${a}x ${term(b)}. What is the value of f(${k})?`,
        answer: String(ans),
        traps: safeTraps([
          () => ({ value: String(a + k + b), why: "added instead of multiplying a·k" }),
          () => ({ value: String(a * k - b), why: "subtracted the constant" }),
          () => ({ value: String(a * -k + b), why: "dropped the sign of the input" }),
        ]),
        explanation: `Substitute x = ${k}: f(${k}) = ${a}(${k}) ${term(b)} = ${ans}.`,
        tags: ["function-evaluation"],
        check: String([k].map((t) => a * t + b)[0]),
      };
    }
    const ans = a * k * k + b * k + c;
    return {
      prompt: `The function f is defined by f(x) = ${a}x² ${term(b)}x ${term(c)}. What is the value of f(${k})?`,
      answer: String(ans),
      traps: safeTraps([
        () => ({ value: String(a * k * a * k + b * k + c), why: `squared the product ${a}·${k} instead of only ${k}` }),
        () => ({ value: String(-a * k * k + b * k + c), why: `treated (${k})² as −${k * k}` }),
        () => ({ value: String(a * k * k + b * k - c), why: "subtracted the constant term" }),
        () => ({ value: String(a * k * k + c), why: "left out the linear term" }),
      ]),
      explanation: `Substitute x = ${k}: ${a}(${k})² ${term(b)}(${k}) ${term(c)} = ${a * k * k} ${term(b * k)} ${term(c)} = ${ans}.`,
      tags: ["function-evaluation", "quadratic"],
      // Horner's method, a different evaluation order from the line above.
      check: String((a * k + b) * k + c),
    };
  },
};

// ---------------------------------------------------------------------------
// ADVANCED MATH
// ---------------------------------------------------------------------------

const quadraticRoots: Generator = {
  id: "advanced.quadratic-roots",
  topic: "ADVANCED_MATH",
  levels: [4, 10],
  make(r, level) {
    let p = 0, q = 0;
    const m = 3 + level;
    do {
      p = r.int(-m, m);
      q = r.int(-m, m);
    } while (p === q || p === 0 || q === 0);
    const lead = level >= 7 ? r.int(2, 4) : 1;
    const B = -lead * (p + q);
    const C = lead * p * q;
    const poly = `${lead === 1 ? "" : lead}x² ${term(B)}x ${term(C)} = 0`;
    const ask = r.pick(["sum", "larger", "product"] as const);
    const ans = ask === "sum" ? p + q : ask === "product" ? p * q : Math.max(p, q);
    const label = ask === "sum" ? "the sum of the solutions" : ask === "product" ? "the product of the solutions" : "the larger solution";

    const roots: number[] = [];
    for (let t = -80; t <= 80; t++) if (lead * t * t + B * t + C === 0) roots.push(t);
    const check = ask === "sum" ? roots.reduce((s, v) => s + v, 0) : ask === "product" ? roots.reduce((s, v) => s * v, 1) : Math.max(...roots);

    return {
      prompt: `What is ${label} of the equation ${poly}?`,
      answer: String(ans),
      traps: safeTraps([
        () => ({ value: String(ask === "sum" ? -(p + q) : ask === "larger" ? Math.min(p, q) : -(p * q)), why: ask === "larger" ? "picked the smaller solution" : "got the sign wrong when reading the factors" }),
        () => ({ value: String(ask === "sum" ? p * q : p + q), why: ask === "sum" ? "found the product instead of the sum" : "found the sum instead of the product" }),
        () => ({ value: String(-ans), why: "forgot that (x − r) = 0 gives x = +r" }),
        () => ({ value: String(B), why: "used the middle coefficient directly" }),
      ]),
      explanation: `Factor: ${lead === 1 ? "" : `${lead}`}(x ${term(-p)})(x ${term(-q)}) = 0, so x = ${p} or x = ${q}. ${label[0].toUpperCase()}${label.slice(1)} is ${ans}.`,
      tags: ["quadratic", "factoring"],
      check: String(check),
    };
  },
};

const exponentRules: Generator = {
  id: "advanced.exponents",
  topic: "ADVANCED_MATH",
  levels: [3, 9],
  make(r, level) {
    const base = r.int(2, 5);
    const m = r.int(2, 4 + Math.floor(level / 2));
    const n = r.int(2, 5);
    if (level < 6) {
      const k = r.int(1, m + n - 1);
      const x = m + n - k;
      return {
        prompt: `If ${base}ˣ = (${base}^${m} · ${base}^${n}) / ${base}^${k}, what is the value of x?`,
        answer: String(x),
        traps: safeTraps([
          () => ({ value: String(m * n - k), why: "multiplied exponents when multiplying powers of the same base" }),
          () => ({ value: String(m + n + k), why: "added the exponent in the denominator" }),
          () => ({ value: String(Math.floor((m + n) / k)), why: "divided the exponents instead of subtracting" }),
        ]),
        explanation: `Multiplying powers adds exponents and dividing subtracts them: ${m} + ${n} − ${k} = ${x}.`,
        tags: ["exponent-rules"],
        check: (() => {
          const num = BigInt(base) ** BigInt(m) * BigInt(base) ** BigInt(n);
          const den = BigInt(base) ** BigInt(k);
          for (let t = 0; t <= 60; t++) if (BigInt(base) ** BigInt(t) * den === num) return String(t);
          return "NOT_FOUND";
        })(),
      };
    }
    const k = r.int(1, 6);
    const x = m * n + k;
    return {
      prompt: `If ${base}ˣ = (${base}^${m})^${n} · ${base}^${k}, what is the value of x?`,
      answer: String(x),
      traps: safeTraps([
        () => ({ value: String(m + n + k), why: "added exponents when raising a power to a power" }),
        () => ({ value: String(m * n * k), why: "multiplied every exponent" }),
        () => ({ value: String(m * (n + k)), why: "applied the outer exponent to the extra factor too" }),
      ]),
      explanation: `A power raised to a power multiplies exponents: (${base}^${m})^${n} = ${base}^${m * n}. Then add ${k}: x = ${m * n} + ${k} = ${x}.`,
      tags: ["exponent-rules", "power-of-a-power"],
      check: (() => {
        const target = (BigInt(base) ** BigInt(m)) ** BigInt(n) * BigInt(base) ** BigInt(k);
        for (let t = 0; t <= 80; t++) if (BigInt(base) ** BigInt(t) === target) return String(t);
        return "NOT_FOUND";
      })(),
    };
  },
};

// ---------------------------------------------------------------------------
// GEOMETRY
// ---------------------------------------------------------------------------

const TRIPLES: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]];

const pythagorean: Generator = {
  id: "geometry.pythagorean",
  topic: "GEOMETRY",
  levels: [1, 7],
  make(r, level) {
    const [a0, b0, c0] = r.pick(level <= 3 ? TRIPLES.slice(0, 2) : TRIPLES);
    const s = r.int(1, level <= 3 ? 3 : 4);
    const [a, b, c] = [a0 * s, b0 * s, c0 * s];
    const findHyp = level <= 4 ? true : r.chance(0.4);
    if (findHyp) {
      let h = 0;
      for (let t = 1; t <= 200; t++) if (t * t === a * a + b * b) h = t;
      return {
        prompt: `A right triangle has legs of length ${a} and ${b}. What is the length of its hypotenuse?`,
        answer: String(c),
        traps: safeTraps([
          () => ({ value: String(a + b), why: "added the legs" }),
          () => ({ value: String(a * a + b * b), why: "forgot to take the square root" }),
          () => ({ value: String(Math.abs(b - a)), why: "subtracted the legs" }),
        ]),
        explanation: `c² = ${a}² + ${b}² = ${a * a + b * b}, so c = ${c}.`,
        tags: ["pythagorean-theorem", "right-triangle"],
        check: String(h),
      };
    }
    let leg = 0;
    for (let t = 1; t <= 200; t++) if (t * t === c * c - a * a) leg = t;
    return {
      prompt: `A right triangle has a hypotenuse of length ${c} and one leg of length ${a}. What is the length of the other leg?`,
      answer: String(b),
      traps: safeTraps([
        () => ({ value: String(c - a), why: "subtracted the lengths directly" }),
        () => ({ value: String(c * c - a * a), why: "forgot to take the square root" }),
        () => ({ value: String(Math.round(Math.sqrt(c * c + a * a))), why: "added the squares instead of subtracting" }),
      ]),
      explanation: `b² = ${c}² − ${a}² = ${c * c - a * a}, so b = ${b}.`,
      tags: ["pythagorean-theorem", "right-triangle"],
      check: String(leg),
    };
  },
};

// Regular polygons whose angles are whole numbers (n divides 360).
const REGULAR_N = [5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 60];

const polygonAngles: Generator = {
  id: "geometry.polygon-angles",
  topic: "GEOMETRY",
  levels: [4, 7],
  make(r, level) {
    const n = r.pick(REGULAR_N);
    const variant = r.pick(level >= 6 ? ["sum", "interior", "sides-from-exterior", "sides-from-interior"] : ["interior", "exterior", "sum"]);
    if (variant === "sum") {
      return {
        prompt: `What is the sum, in degrees, of the interior angles of a convex polygon with ${n} sides?`,
        answer: String(180 * (n - 2)),
        traps: safeTraps([
          () => ({ value: String(180 * n), why: "used 180n instead of 180(n − 2)" }),
          () => ({ value: String(180 * (n - 1)), why: "subtracted 1 instead of 2" }),
          () => ({ value: String(360), why: "used the sum of the exterior angles" }),
        ]),
        explanation: `Split the polygon into ${n - 2} triangles: ${n - 2} × 180° = ${180 * (n - 2)}°.`,
        tags: ["polygon", "interior-angles"],
        check: String((() => { let sum = 0; for (let i = 0; i < n - 2; i++) sum += 180; return sum; })()),
      };
    }
    if (variant === "exterior") {
      return {
        prompt: `What is the measure, in degrees, of each exterior angle of a regular polygon with ${n} sides?`,
        answer: String(360 / n),
        traps: safeTraps([
          () => ({ value: String(180 - 360 / n), why: "found the interior angle instead" }),
          () => ({ value: String(180 / n), why: "divided 180 by n" }),
          () => ({ value: String((180 * (n - 2)) / n / 2), why: "halved the interior angle" }),
        ]),
        explanation: `The exterior angles of any convex polygon sum to 360°, so each is 360° / ${n} = ${360 / n}°.`,
        tags: ["polygon", "exterior-angles"],
        check: String((() => { for (let t = 1; t <= 180; t++) if (t * n === 360) return t; return -1; })()),
      };
    }
    if (variant === "sides-from-exterior") {
      const ext = 360 / n;
      return {
        prompt: `Each exterior angle of a regular polygon measures ${ext}°. How many sides does the polygon have?`,
        answer: String(n),
        traps: safeTraps([
          () => ({ value: String(180 / ext), why: "divided 180 by the exterior angle" }),
          () => ({ value: String(n - 2), why: "subtracted 2 after dividing" }),
          () => ({ value: String(n + 2), why: "added 2 after dividing" }),
        ]),
        explanation: `Exterior angles sum to 360°, so the number of sides is 360 / ${ext} = ${n}.`,
        tags: ["polygon", "exterior-angles"],
        check: String((() => { for (let t = 3; t <= 360; t++) if (360 / t === ext) return t; return -1; })()),
      };
    }
    const interior = 180 - 360 / n;
    if (variant === "sides-from-interior") {
      return {
        prompt: `Each interior angle of a regular polygon measures ${interior}°. How many sides does the polygon have?`,
        answer: String(n),
        traps: safeTraps([
          () => ({ value: String(Math.round(360 / interior)), why: "divided 360 by the interior angle" }),
          () => ({ value: String(Math.round(180 / (180 - interior))), why: "used 180 instead of 360 for the exterior angles" }),
          () => ({ value: String(n - 2), why: "subtracted 2 after dividing" }),
        ]),
        explanation: `The exterior angle is 180° − ${interior}° = ${180 - interior}°. Sides = 360 / ${180 - interior} = ${n}.`,
        tags: ["polygon", "interior-angles"],
        check: String((() => { for (let t = 3; t <= 360; t++) if ((180 * (t - 2)) / t === interior) return t; return -1; })()),
      };
    }
    return {
      prompt: `What is the measure, in degrees, of each interior angle of a regular polygon with ${n} sides?`,
      answer: String(interior),
      traps: safeTraps([
        () => ({ value: String(180 / n), why: "divided 180 by n" }),
        () => ({ value: String(360 / n), why: "found the exterior angle instead" }),
        () => ({ value: String(180 * (n - 2)), why: "found the angle sum, not a single angle" }),
      ]),
      explanation: `Interior angle sum = 180(${n} − 2) = ${180 * (n - 2)}°. Divide among ${n} equal angles: ${interior}°.`,
      tags: ["polygon", "regular-polygon"],
      // Interior = 180 − exterior, where exterior = 360/n.
      check: String((180 * (n - 2)) / n),
    };
  },
};

const circleArea: Generator = {
  id: "geometry.circle",
  topic: "GEOMETRY",
  levels: [3, 7],
  make(r, level) {
    const radius = r.int(2, 4 + level * 2);
    const circ = 2 * radius;
    if (r.chance(0.5)) {
      return {
        prompt: `A circle has an area of ${radius * radius}π. What is the circumference of the circle, in terms of π?`,
        answer: `${circ}π`,
        traps: safeTraps([
          () => ({ value: `${radius}π`, why: "used πr instead of 2πr" }),
          () => ({ value: `${radius * radius}π`, why: "reused the area as the circumference" }),
          () => ({ value: `${circ * circ}π`, why: "squared the diameter" }),
          () => ({ value: `${2 * radius * radius}π`, why: "doubled the area instead of finding the radius" }),
        ]),
        explanation: `Area = πr² = ${radius * radius}π, so r = ${radius}. Circumference = 2πr = ${circ}π.`,
        tags: ["circle", "area", "circumference"],
        check: (() => {
          for (let t = 1; t <= 200; t++) if (t * t === radius * radius) return `${2 * t}π`;
          return "NOT_FOUND";
        })(),
      };
    }
    return {
      prompt: `A circle has a circumference of ${circ}π. What is the area of the circle, in terms of π?`,
      answer: `${radius * radius}π`,
      traps: safeTraps([
        () => ({ value: `${circ * circ}π`, why: "squared the circumference's coefficient (used the diameter)" }),
        () => ({ value: `${radius}π`, why: "forgot to square the radius" }),
        () => ({ value: `${circ * radius}π`, why: "used 2πr² instead of πr²" }),
        () => ({ value: `${circ}π`, why: "reused the circumference as the area" }),
      ]),
      explanation: `C = 2πr = ${circ}π, so r = ${radius}. Area = πr² = ${radius * radius}π.`,
      tags: ["circle", "area", "circumference"],
      check: (() => {
        for (let t = 1; t <= 200; t++) if (2 * t === circ) return `${t * t}π`;
        return "NOT_FOUND";
      })(),
    };
  },
};

// ---------------------------------------------------------------------------
// DATA ANALYSIS
// ---------------------------------------------------------------------------

const percentChange: Generator = {
  id: "data.percent-change",
  topic: "DATA_ANALYSIS",
  levels: [1, 8],
  make(r, level) {
    if (level < 5) {
      const base = r.int(1, 12) * 20;
      const pct = r.pick([10, 20, 25, 40, 50, 60, 75]);
      const inc = r.chance(0.5);
      const next = inc ? base + (base * pct) / 100 : base - (base * pct) / 100;
      const diff = Math.abs(next - base);
      return {
        prompt: `A price ${inc ? "increased" : "decreased"} from $${base} to $${next}. By what percent did the price ${inc ? "increase" : "decrease"}?`,
        answer: `${pct}%`,
        traps: safeTraps([
          () => ({ value: `${diff}%`, why: "reported the dollar change as a percent" }),
          () => ({ value: `${Math.round((next / base) * 100)}%`, why: "gave the new price as a percent of the old, not the change" }),
          () => ({ value: `${Math.round((diff / next) * 100)}%`, why: "divided by the new price instead of the original" }),
        ]),
        explanation: `Change = $${diff}. Percent change = ${diff} / ${base} × 100 = ${pct}%.`,
        tags: ["percent-change"],
        check: `${Math.round(((Math.abs(next - base) * 100) / base))}%`,
      };
    }
    const base = 400 * r.int(1, 10);
    const up = r.pick([10, 20, 25, 50]);
    const down = r.pick([10, 20, 25, 50]);
    const mid = (base * (100 + up)) / 100;
    const fin = (mid * (100 - down)) / 100;
    return {
      prompt: `An item originally priced at $${base} is marked up ${up}%, and then the new price is discounted ${down}%. What is the final price?`,
      answer: String(fin),
      traps: safeTraps([
        () => ({ value: String((base * (100 + up - down)) / 100), why: `treated the changes as a single ${up - down}% change` }),
        () => ({ value: String(mid), why: "ignored the discount" }),
        () => ({ value: String((base * (100 - down)) / 100), why: "ignored the markup" }),
      ]),
      explanation: `After the markup: ${base} × ${(100 + up) / 100} = ${mid}. After the discount: ${mid} × ${(100 - down) / 100} = ${fin}.`,
      tags: ["percent-change", "multi-step"],
      check: String(Math.round((base * (100 + up) * (100 - down)) / 10000)),
    };
  },
};

const GROUPS = [
  { noun: "students", a: "boys", b: "girls" },
  { noun: "marbles", a: "red marbles", b: "blue marbles" },
  { noun: "pets", a: "cats", b: "dogs" },
  { noun: "books", a: "fiction books", b: "nonfiction books" },
  { noun: "tickets", a: "adult tickets", b: "child tickets" },
];

const ratio: Generator = {
  id: "data.ratio",
  topic: "DATA_ANALYSIS",
  levels: [1, 6],
  make(r, level) {
    let a = r.int(1, 2 + level);
    let b = r.int(1, 2 + level);
    while (gcd(a, b) !== 1 || a === b) {
      a = r.int(1, 2 + level);
      b = r.int(1, 2 + level);
    }
    const unit = r.int(2, 9);
    const total = (a + b) * unit;
    const g = r.pick(GROUPS);
    const askB = r.chance(0.5);
    const ans = (askB ? b : a) * unit;
    return {
      prompt: `In a group of ${total} ${g.noun}, the ratio of ${g.a} to ${g.b} is ${a}:${b}. How many ${askB ? g.b : g.a} are in the group?`,
      answer: String(ans),
      traps: safeTraps([
        () => ({ value: String((askB ? a : b) * unit), why: "used the other part of the ratio" }),
        () => ({ value: String(ans + unit), why: "counted one extra part" }),
        () => {
          if (ans - unit <= 0) throw 0; // a count of zero or less isn't a believable choice
          return { value: String(ans - unit), why: "counted one fewer part" };
        },
        () => ({ value: String((askB ? b : a) * (a + b)), why: "multiplied the ratio number by the sum of the parts" }),
      ]),
      explanation: `The parts add to ${a} + ${b} = ${a + b}, so each part is ${total} / ${a + b} = ${unit}. ${askB ? g.b : g.a}: ${askB ? b : a} × ${unit} = ${ans}.`,
      tags: ["ratio", "proportion"],
      check: (() => {
        for (let t = 1; t <= total; t++) if (t * (a + b) === total) return String((askB ? b : a) * t);
        return "NOT_FOUND";
      })(),
    };
  },
};

// ---------------------------------------------------------------------------
// WORD PROBLEMS
// ---------------------------------------------------------------------------

const CONTEXTS = [
  { who: "A gym", fee: "a one-time joining fee", per: "per month", unit: "months", noun: "membership" },
  { who: "A taxi service", fee: "a base fare", per: "per mile", unit: "miles", noun: "ride" },
  { who: "A plumber", fee: "a service-call fee", per: "per hour", unit: "hours", noun: "job" },
  { who: "A tutoring center", fee: "a registration fee", per: "per session", unit: "sessions", noun: "package" },
  { who: "A print shop", fee: "a setup fee", per: "per page", unit: "pages", noun: "order" },
];

const flatPlusRate: Generator = {
  id: "word.fee-plus-rate",
  topic: "WORD_PROBLEMS",
  levels: [2, 9],
  make(r, level) {
    const ctx = r.pick(CONTEXTS);
    if (level < 6) {
      const rate = r.int(2, 6 + level) * 2;
      const fee = r.int(2, 30) * 5;
      const n = r.int(2, 6 + level);
      const total = fee + rate * n;
      return {
        prompt: `${ctx.who} charges ${ctx.fee} of $${fee} plus $${rate} ${ctx.per}. A customer's total for one ${ctx.noun} is $${total}. For how many ${ctx.unit} was the customer charged?`,
        answer: String(n),
        traps: safeTraps([
          () => ({ value: frac(total, rate), why: "divided the total without removing the fee" }),
          () => ({ value: frac(total - fee, 1), why: "subtracted the fee but never divided by the rate" }),
          () => ({ value: frac(total + fee, rate), why: "added the fee instead of subtracting it" }),
        ]),
        explanation: `Total = ${fee} + ${rate}n = ${total}. So ${rate}n = ${total - fee} and n = ${n}.`,
        tags: ["linear-model", "word-problem"],
        check: (() => {
          for (let t = 0; t <= 1000; t++) if (fee + rate * t === total) return String(t);
          return "NOT_FOUND";
        })(),
      };
    }
    // Two plans cost the same after n units.
    let m1 = 0, m2 = 0, n = 0;
    do {
      m1 = r.int(3, 18);
      m2 = r.int(1, m1 - 1);
      n = r.int(3, 20);
    } while (m1 <= m2);
    const f1 = r.int(1, 8) * 5;
    const f2 = f1 + (m1 - m2) * n;
    return {
      prompt: `${ctx.who} offers two plans. Plan A has ${ctx.fee} of $${f1} plus $${m1} ${ctx.per}. Plan B has ${ctx.fee} of $${f2} plus $${m2} ${ctx.per}. For how many ${ctx.unit} will the two plans cost the same?`,
      answer: String(n),
      traps: safeTraps([
        () => ({ value: frac(f1 + f2, m1 + m2), why: "added the fees and the rates instead of finding where they cross" }),
        () => ({ value: frac(f2 - f1, m1 + m2), why: "added the rates instead of subtracting them" }),
        () => ({ value: String(n + 1), why: "was off by one when solving" }),
        () => ({ value: String(f2 - f1), why: "forgot to divide by the difference in rates" }),
      ]),
      explanation: `Set ${f1} + ${m1}n = ${f2} + ${m2}n. Then ${m1 - m2}n = ${f2 - f1}, so n = ${n}.`,
      tags: ["linear-model", "system", "word-problem"],
      check: (() => {
        for (let t = 0; t <= 1000; t++) if (f1 + m1 * t === f2 + m2 * t) return String(t);
        return "NOT_FOUND";
      })(),
    };
  },
};

const averageSpeed: Generator = {
  id: "word.average-speed",
  topic: "WORD_PROBLEMS",
  levels: [8, 10],
  make(r) {
    for (let tries = 0; tries < 500; tries++) {
      const s1 = r.int(20, 80);
      const s2 = r.int(20, 80);
      const t1 = r.int(1, 6);
      const t2 = r.int(1, 6);
      if (s1 === s2 || t1 === t2) continue;
      const dist = s1 * t1 + s2 * t2;
      const time = t1 + t2;
      if (dist % time !== 0) continue;
      const avg = dist / time;
      const naive = (s1 + s2) / 2;
      if (!Number.isInteger(naive) || naive === avg) continue;
      return {
        prompt: `A car travels ${t1} hour${t1 > 1 ? "s" : ""} at ${s1} miles per hour and then ${t2} hour${t2 > 1 ? "s" : ""} at ${s2} miles per hour. What is the car's average speed, in miles per hour, for the whole trip?`,
        answer: String(avg),
        traps: safeTraps([
          () => ({ value: String(naive), why: "averaged the two speeds without weighting by time" }),
          () => ({ value: String(dist), why: "gave the total distance, not the speed" }),
          () => ({ value: String(Math.round(dist / Math.max(t1, t2))), why: "divided by only the longer time" }),
        ]),
        explanation: `Distance = ${s1}(${t1}) + ${s2}(${t2}) = ${dist} miles. Time = ${time} hours. Average speed = ${dist} / ${time} = ${avg} mph.`,
        tags: ["rate", "average-speed"],
        check: (() => {
          for (let t = 1; t <= 200; t++) if (t * time === dist) return String(t);
          return "NOT_FOUND";
        })(),
      };
    }
    throw new Error("no integer average-speed instance found");
  },
};

// ---------------------------------------------------------------------------
// STATISTICS
// ---------------------------------------------------------------------------

const centerOfData: Generator = {
  id: "stats.mean-median",
  topic: "STATISTICS",
  levels: [1, 8],
  make(r, level) {
    const even = level >= 5;
    const asksMedian = r.chance(0.5);
    for (let tries = 0; tries < 500; tries++) {
      const n = even ? r.pick([4, 6, 8]) : r.pick([5, 7, 9]);
      const hi = 10 + level * 6;
      const values = Array.from({ length: n }, () => r.int(1, hi));
      const sorted = [...values].sort((x, y) => x - y);
      const mid = n >> 1;
      const median = n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const sum = values.reduce((s, v) => s + v, 0);
      const mean = sum / n;
      const target = asksMedian ? median : mean;
      // Keep mean and median both whole numbers so wrong choices match the answer's format.
      if (!Number.isInteger(mean) || !Number.isInteger(median) || median === mean) continue;
      return {
        prompt: `What is the ${asksMedian ? "median" : "mean"} of the data set ${values.join(", ")}?`,
        answer: String(target),
        traps: safeTraps([
          () => ({ value: String(asksMedian ? mean : median), why: asksMedian ? "found the mean instead of the median" : "found the median instead of the mean" }),
          () => ({ value: String(asksMedian ? values[mid] : sum), why: asksMedian ? "took the middle value without sorting first" : "gave the sum without dividing by the count" }),
          () => ({ value: String(sorted[n - 1] - sorted[0]), why: "found the range" }),
          () => ({ value: String(asksMedian ? sorted[mid - 1 + (n % 2)] : Math.round(sum / (n + 1))), why: asksMedian ? "picked one middle value instead of averaging the two" : "divided by the wrong count" }),
        ]),
        explanation: asksMedian
          ? `Sorted: ${sorted.join(", ")}. The ${n % 2 ? "middle value" : "average of the two middle values"} is ${median}.`
          : `Sum = ${sum}. Mean = ${sum} / ${n} = ${mean}.`,
        tags: [asksMedian ? "median" : "mean", "statistics"],
        check: String(
          asksMedian
            ? n % 2
              ? [...values].sort((x, y) => y - x)[mid]
              : ([...values].sort((x, y) => y - x)[mid - 1] + [...values].sort((x, y) => y - x)[mid]) / 2
            : values.reduce((s, v) => s + v, 0) / values.length,
        ),
      };
    }
    throw new Error("no integer instance found");
  },
};

const missingValueMean: Generator = {
  id: "stats.new-mean",
  topic: "STATISTICS",
  levels: [4, 10],
  make(r, level) {
    for (let tries = 0; tries < 500; tries++) {
      const n = r.int(3, 6 + Math.floor(level / 2));
      const mean = r.int(20, 80);
      const dm = r.int(-6 - level, 6 + level);
      const newMean = mean + dm;
      const value = (n + 1) * newMean - n * mean; // the sum grew by exactly this much
      if (value <= 0 || value > 200 || dm === 0) continue;
      return {
        prompt: `The mean of ${n} numbers is ${mean}. After a new number is added to the list, the mean of the ${n + 1} numbers is ${newMean}. What is the value of the new number?`,
        answer: String(value),
        traps: safeTraps([
          () => ({ value: String(newMean), why: "gave the new mean instead of the new number" }),
          () => ({ value: String(Math.abs(dm)), why: "gave only the change in the mean" }),
          () => ({ value: String(n * newMean), why: "multiplied by n instead of n + 1" }),
          () => ({ value: String(newMean + dm), why: "added the change in the mean to the new mean" }),
        ]),
        explanation: `Original sum = ${n} × ${mean} = ${n * mean}. New sum = ${n + 1} × ${newMean} = ${(n + 1) * newMean}. New number = ${(n + 1) * newMean} − ${n * mean} = ${value}.`,
        tags: ["mean", "statistics", "multi-step"],
        check: (() => {
          for (let t = 0; t <= 400; t++) if ((n * mean + t) / (n + 1) === newMean) return String(t);
          return "NOT_FOUND";
        })(),
      };
    }
    throw new Error("no valid instance found");
  },
};

export const GENERATORS: Generator[] = [
  linearEquation,
  linearSystem,
  slope,
  evaluateFunction,
  quadraticRoots,
  exponentRules,
  pythagorean,
  polygonAngles,
  circleArea,
  percentChange,
  ratio,
  flatPlusRate,
  averageSpeed,
  centerOfData,
  missingValueMean,
  ...EXTRA_GENERATORS,
];
