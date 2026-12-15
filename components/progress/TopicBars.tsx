import { pct, type TopicStat } from "@/lib/progress";

export function TopicBars({ topics, empty }: { topics: TopicStat[]; empty: string }) {
  if (!topics.length) return <p className="text-sm text-white/50">{empty}</p>;
  const sorted = [...topics].sort((a, b) => pct(a.correct, a.answered) - pct(b.correct, b.answered));
  return (
    <ul className="flex flex-col gap-4">
      {sorted.map((t) => {
        const p = pct(t.correct, t.answered);
        return (
          <li key={t.key}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{t.label}</span>
              <span className="text-white/55">{p}% <span className="text-white/35">of {t.answered}</span></span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10" role="meter" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={`${t.label} accuracy`}>
              <div className="h-full rounded-full bg-scheme-gradient" style={{ width: `${Math.max(p, 2)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
