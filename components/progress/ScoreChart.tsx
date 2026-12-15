"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import type { ProgressDTO } from "@/lib/progress";

export function ScoreChart({ scores }: { scores: ProgressDTO["scores"] }) {
  if (!scores.length) return <p className="py-10 text-center text-sm text-white/50">Finish a game and your scores will show up here.</p>;
  const data = scores.map((s) => ({ label: format(new Date(s.date), "MMM d"), score: s.score }));
  return (
    <div className="h-56 w-full" role="img" aria-label="Score of your last finished games">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.06)" }} contentStyle={{ background: "#14110c", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, color: "#fff" }} formatter={(v) => [Number(v).toLocaleString(), "Score"]} />
          <Bar dataKey="score" fill="var(--scheme-accent)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
