// A quiet, decorative 8x8 board. Pure CSS: a piece drops in, then a row clears.
const ROWS = [
  "........",
  "........",
  "...1....",
  "..12....",
  ".123.4..",
  "21234.5.",
  "1223455.",
  "12334455",
];

export function HeroBoard() {
  let n = 0;
  return (
    <div aria-hidden="true" className="glass-card mx-auto w-full max-w-[400px] rounded-3xl p-4">
      <div className="grid grid-cols-8 gap-1.5">
        {ROWS.flatMap((row, r) =>
          row.split("").map((ch, c) => {
            const key = `${r}-${c}`;
            if (ch === ".") return <div key={key} className="aspect-square rounded-md bg-white/[0.06]" />;
            const delay = 0.15 + n++ * 0.045;
            return (
              <div
                key={key}
                className={`aspect-square rounded-md board-cell-drop ${r === 7 ? "board-cell-clear" : ""}`}
                style={{ background: `var(--scheme-piece-${ch})`, animationDelay: `${delay}s` }}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
