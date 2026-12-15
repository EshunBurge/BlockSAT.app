import type { Rng } from "@/lib/questions/rng";
import { SHAPES } from "./pieces";

export type Grid = boolean[][];
export type Shape = boolean[][];
const N = 8;

export const emptyGrid = (): Grid => Array.from({ length: N }, () => Array<boolean>(N).fill(false));

const fits = (g: Grid, s: Shape, r: number, c: number) => {
  for (let i = 0; i < s.length; i++)
    for (let j = 0; j < s[i].length; j++) if (s[i][j] && (r + i >= N || c + j >= N || g[r + i][c + j])) return false;
  return true;
};

/** Grid after placing the shape and clearing any full lines. */
function drop(g: Grid, s: Shape, r: number, c: number): { grid: Grid; lines: number } {
  const n = g.map((row) => [...row]);
  for (let i = 0; i < s.length; i++) for (let j = 0; j < s[i].length; j++) if (s[i][j]) n[r + i][c + j] = true;
  const rows = n.map((row, i) => (row.every(Boolean) ? i : -1)).filter((i) => i >= 0);
  const cols = [...Array(N).keys()].filter((j) => n.every((row) => row[j]));
  for (const i of rows) n[i].fill(false);
  for (const j of cols) for (let i = 0; i < N; i++) n[i][j] = false;
  return { grid: n, lines: rows.length + cols.length };
}

function placements(g: Grid, s: Shape): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (fits(g, s, r, c)) out.push([r, c]);
  return out;
}

/** Can all of these pieces be placed one after another, in some order and position? */
export function canPlaceAll(g: Grid, shapes: Shape[]): boolean {
  if (shapes.length === 0) return true;
  for (let i = 0; i < shapes.length; i++) {
    const rest = shapes.filter((_, k) => k !== i);
    for (const [r, c] of placements(g, shapes[i])) if (canPlaceAll(drop(g, shapes[i], r, c).grid, rest)) return true;
  }
  return false;
}

/** How many of the pieces can be placed one after another (best order). */
export function placeableCount(g: Grid, shapes: Shape[]): number {
  let best = 0;
  const go = (grid: Grid, rest: Shape[], done: number) => {
    best = Math.max(best, done);
    if (best === shapes.length) return;
    for (let i = 0; i < rest.length && best < shapes.length; i++) {
      const left = rest.filter((_, k) => k !== i);
      for (const [r, c] of placements(grid, rest[i])) {
        go(drop(grid, rest[i], r, c).grid, left, done + 1);
        if (best === shapes.length) return;
      }
    }
  };
  go(g, shapes, 0);
  return best;
}

const cells = (s: Shape) => s.reduce((a, row) => a + row.filter(Boolean).length, 0);
const fillRatio = (g: Grid) => g.flat().filter(Boolean).length / (N * N);

/** Weight of each shape for this board: favour line-completing and small pieces when crowded, big ones when open. */
function weights(g: Grid): number[] {
  const fill = fillRatio(g);
  return SHAPES.map((s) => {
    const spots = placements(g, s);
    if (spots.length === 0) return 0;
    const size = cells(s);
    let w = 1;
    if (fill > 0.45) {
      const clears = spots.some(([r, c]) => drop(g, s, r, c).lines > 0);
      w *= (clears ? 3 : 1) * (size <= 4 ? 1.6 : size >= 8 ? 0.3 : 1) * Math.min(2, 0.5 + spots.length / 8);
    } else if (fill < 0.25) {
      w *= size >= 5 ? 1.5 : 1;
    }
    return w;
  });
}

function pickShape(g: Grid, rng: Rng, w: number[]): number {
  const total = w.reduce((a, b) => a + b, 0);
  if (total <= 0) return rng.int(0, SHAPES.length - 1);
  let roll = rng.next() * total;
  for (let i = 0; i < w.length; i++) if ((roll -= w[i]) <= 0) return i;
  return w.length - 1;
}

/**
 * Deals three pieces. On a crowded board the hand is guaranteed to be
 * solvable (all three can be placed one after another); on an open board it
 * only has to have a legal move. If no solvable hand turns up quickly, the
 * hand that fits the most pieces is returned, so a loss is never the dealer's doing.
 */
export function dealPieces(g: Grid, rng: Rng): Shape[] {
  const fill = fillRatio(g);
  const w = weights(g);
  let best: Shape[] = [];
  let bestScore = -1;
  for (let attempt = 0; attempt < 40; attempt++) {
    const hand = [0, 1, 2].map(() => SHAPES[pickShape(g, rng, w)]);
    if (fill <= 0.4) {
      if (hand.some((s) => placements(g, s).length > 0)) return hand;
      continue;
    }
    const n = placeableCount(g, hand);
    if (n === 3) return hand;
    if (n > bestScore) {
      best = hand;
      bestScore = n;
    }
  }
  return best.length ? best : [0, 1, 2].map(() => SHAPES[pickShape(g, rng, w)]);
}
