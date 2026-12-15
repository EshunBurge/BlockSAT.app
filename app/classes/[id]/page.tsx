"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/shared/AppShell";
import { Card } from "@/components/progress/Card";
import { TopicBars } from "@/components/progress/TopicBars";
import { Button } from "@/components/ui/button";
import { useClassDetail, useDeleteClass, useRemoveStudent } from "@/hooks/useClasses";
import { TOPIC_LABELS } from "@/lib/progress";

const fmtPct = (n: number | null) => (n === null ? "–" : `${n}%`);
const DAY = 86_400_000;

function lastActive(iso: string | null) {
  if (!iso) return "Never";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
}

export default function ClassDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data, isError, error } = useClassDetail(id);
  const remove = useRemoveStudent(id);
  const del = useDeleteClass();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isError) {
    return (
      <AppShell>
        <p className="text-white/70">{(error as Error).message}</p>
        <Link href="/classes" className="mt-4 inline-block text-scheme-accent hover:underline">Back to classes</Link>
      </AppShell>
    );
  }
  if (!data) return <AppShell><div /></AppShell>;

  const inviteUrl = typeof window === "undefined" ? "" : `${window.location.origin}/classes?code=${data.code}`;
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error("Could not copy. Select the text and copy it.");
    }
  };
  const exportCsv = () => {
    const header = ["Username", "Level", "Streak", "Answered this week", "Accuracy", "Reading accuracy", "Math accuracy", "Total answered", "Last active"];
    const rows = data.members.map((m) => [m.username, m.level, m.streak, m.weekAnswered, fmtPct(m.accuracy), fmtPct(m.readingAccuracy), fmtPct(m.mathAccuracy), m.questionsAnswered, lastActive(m.lastPlayedAt)]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${data.name.replace(/[^\w -]/g, "")}-progress.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const topics = data.topics.map((t) => ({ ...t, label: TOPIC_LABELS[t.key] ?? t.key, avgMs: 0 }));

  return (
    <AppShell>
      <Link href="/classes" className="mb-4 inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white"><ArrowLeft className="h-4 w-4" />All classes</Link>
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-bold">{data.name}</h1>
          <p className="mt-1 text-white/60">Students join with this code:</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span data-testid="class-code" className="rounded-lg bg-white/10 px-3 py-1.5 font-mono text-xl tracking-[0.3em]">{data.code}</span>
            <Button variant="outline" size="sm" className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white" onClick={() => copy(data.code, "Code")}><Copy className="mr-1.5 h-3.5 w-3.5" />Copy code</Button>
            <Button variant="outline" size="sm" className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white" onClick={() => copy(inviteUrl, "Invite link")}>Copy invite link</Button>
          </div>
        </div>
        <Button variant="outline" className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white" onClick={exportCsv} disabled={!data.members.length}><Download className="mr-2 h-4 w-4" />Export CSV</Button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          ["Students", String(data.summary.students)],
          ["Active this week", `${data.summary.activeThisWeek} of ${data.summary.students}`],
          ["Answered this week", String(data.summary.weekAnswered)],
          ["Accuracy this week", fmtPct(data.summary.accuracy)],
        ].map(([label, value]) => (
          <div key={label} className="glass-card rounded-2xl p-5">
            <p className="text-sm text-white/60">{label}</p>
            <p className="mt-1 text-3xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <Card title="Roster" className="mb-6">
        {data.members.length === 0 ? (
          <p className="text-sm text-white/55">No students yet. Share the code or the invite link and they will appear here once they join.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-white/50">
                <tr>
                  {["Student", "Level", "Streak", "This week", "Accuracy", "Reading", "Math", "Last active", ""].map((h) => (
                    <th key={h} scope="col" className="pb-3 pr-4 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.members.map((m) => (
                  <tr key={m.profileId} className="border-t border-white/10">
                    <th scope="row" className="py-3 pr-4 font-medium">{m.username}</th>
                    <td className="pr-4">{m.level}</td>
                    <td className="pr-4">{m.streak}</td>
                    <td className="pr-4">{m.weekAnswered}</td>
                    <td className="pr-4">{fmtPct(m.accuracy)}</td>
                    <td className="pr-4">{fmtPct(m.readingAccuracy)}</td>
                    <td className="pr-4">{fmtPct(m.mathAccuracy)}</td>
                    <td className={`pr-4 ${m.weekAnswered === 0 ? "text-amber-300" : "text-white/70"}`}>{lastActive(m.lastPlayedAt)}</td>
                    <td className="text-right">
                      <Button variant="ghost" size="sm" className="text-white/60 hover:bg-white/10 hover:text-white" aria-label={`Remove ${m.username}`} disabled={remove.isPending} onClick={() => remove.mutate(m.profileId)}>Remove</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Where the class is struggling">
          <p className="mb-4 text-xs text-white/50">Accuracy by topic across all students, last 30 days. Weakest first.</p>
          <TopicBars topics={topics} empty="Topic results appear once students have answered questions." />
        </Card>
        <Card title="Manage class">
          <p className="text-sm leading-relaxed text-white/65">Removing a student, or deleting the class, stops sharing immediately. Student accounts and their own progress are not deleted.</p>
          {confirmDelete ? (
            <div className="mt-4 flex items-center gap-3">
              <Button className="bg-red-500 text-white hover:bg-red-600" disabled={del.isPending} onClick={() => del.mutate(id, { onSuccess: () => router.push("/classes") })}>Yes, delete this class</Button>
              <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            </div>
          ) : (
            <Button variant="outline" className="mt-4 border-red-400/40 bg-transparent text-red-300 hover:bg-red-500/10 hover:text-red-200" onClick={() => setConfirmDelete(true)}><Trash2 className="mr-2 h-4 w-4" />Delete class</Button>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
