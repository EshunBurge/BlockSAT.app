export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

/** Reduced fraction as text: 6/4 -> "3/2", 4/2 -> "2", 1/-3 -> "-1/3". Throws on a zero denominator. */
export function frac(n: number, d: number): string {
  if (d === 0) throw new Error("zero denominator");
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  n /= g;
  d /= g;
  return d === 1 ? `${n}` : `${n}/${d}`;
}

/** "+ 5" or "- 5" for building expressions like `3x + 5`. */
export function term(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${-n}`;
}

/** Numeric value of "12", "-3/2", "45%", "36π" for sorting, or null if the text isn't numeric. */
export function numericValue(text: string): number | null {
  const m = /^(-?\d+)(?:\/(\d+))?(%|π)?$/.exec(text.trim());
  if (!m) return null;
  return m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]);
}
