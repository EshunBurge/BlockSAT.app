"use client";

import { format } from "date-fns";

/** 12 weeks of daily practice, one column per week, oldest on the left. */
export function Heatmap({ activity }: { activity: { date: string; count: number }[] }) {
  const max = Math.max(1, ...activity.map((a) => a.count));
  const first = new Date(activity[0]?.date + "T00:00:00Z");
  const lead = Number.isNaN(first.getTime()) ? 0 : first.getUTCDay();
  const cells: ({ date: string; count: number } | null)[] = [...Array(lead).fill(null), ...activity];
  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  const shade = (lv: number) =>
    lv === 0 ? "rgb(255 255 255 / 0.07)" : `color-mix(in srgb, var(--scheme-accent) ${[0, 30, 50, 75, 100][lv]}%, transparent)`;

  return (
    <div className="overflow-x-auto pb-1">
      <div role="img" aria-label="Questions answered per day over the last 12 weeks" className="grid grid-flow-col grid-rows-7 gap-1" style={{ width: "max-content" }}>
        {cells.map((c, i) =>
          c ? (
            <div
              key={c.date}
              data-testid="heat-cell"
              title={`${format(new Date(c.date + "T12:00:00"), "MMM d")}: ${c.count} question${c.count === 1 ? "" : "s"}`}
              className="h-3.5 w-3.5 rounded-[3px]"
              style={{ background: shade(level(c.count)) }}
            />
          ) : (
            <div key={`pad-${i}`} className="h-3.5 w-3.5" />
          )
        )}
      </div>
    </div>
  );
}
