export function Card({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`glass-card rounded-2xl p-6 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Delta({ now, before, unit = "" }: { now: number; before: number; unit?: string }) {
  const d = now - before;
  if (before === 0 && now === 0) return <span className="text-white/40">no data yet</span>;
  if (d === 0) return <span className="text-white/50">same as last week</span>;
  return <span className={d > 0 ? "text-emerald-300" : "text-rose-300"}>{d > 0 ? "+" : ""}{d}{unit} vs last week</span>;
}
