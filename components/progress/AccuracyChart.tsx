"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { pct, type ProgressDTO } from "@/lib/progress";

export function AccuracyChart({ daily }: { daily: ProgressDTO["daily"] }) {
  const data = daily.map((d) => ({
    label: format(new Date(d.date + "T12:00:00"), "MMM d"),
    accuracy: d.answered ? pct(d.correct, d.answered) : null,
    answered: d.answered,
  }));
  if (!data.some((d) => d.accuracy !== null)) {
    return <p className="py-10 text-center text-sm text-white/50">Answer a few questions and your accuracy trend will appear here.</p>;
  }
  return (
    <div className="h-64 w-full" role="img" aria-label="Daily accuracy over the last 30 days">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="acc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--scheme-accent)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--scheme-accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} />
          <YAxis domain={[0, 100]} unit="%" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ background: "#14110c", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, color: "#fff" }}
            formatter={(v, _n, item) => [`${v}% (${item.payload.answered} answered)`, "Accuracy"]}
          />
          <Area type="monotone" dataKey="accuracy" connectNulls stroke="var(--scheme-accent)" strokeWidth={2} fill="url(#acc)" dot={{ r: 2.5, fill: "var(--scheme-accent)" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
