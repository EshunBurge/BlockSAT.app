"use client";

import Link from "next/link";
import { Award, Lock } from "lucide-react";
import { AppShell } from "@/components/shared/AppShell";
import { useProfile } from "@/hooks/useProfile";
import { useProgress } from "@/hooks/useProgress";
import { Card } from "@/components/progress/Card";
import { AccuracyChart } from "@/components/progress/AccuracyChart";
import { ScoreChart } from "@/components/progress/ScoreChart";
import { TopicBars } from "@/components/progress/TopicBars";
import { Heatmap } from "@/components/progress/Heatmap";
import { pct } from "@/lib/progress";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-card rounded-2xl p-5">
      <p className="text-sm text-white/60">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </div>
  );
}

export default function ProgressPage() {
  const { data: profile } = useProfile();
  const { data: progress, isError } = useProgress();
  if (!profile) return <AppShell><div /></AppShell>;

  const overall = pct(profile.correctAnswers, profile.questionsAnswered);
  const seconds = progress?.avgResponseMs ? `${(progress.avgResponseMs / 1000).toFixed(1)}s` : "–";
  const reading = progress?.topics.filter((t) => t.subject === "READING") ?? [];
  const math = progress?.topics.filter((t) => t.subject === "MATH") ?? [];
  const unlocked = progress?.achievements.filter((a) => a.unlockedAt).length ?? 0;

  return (
    <AppShell>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Your progress</h1>
        <p className="text-white/60">Everything you have answered, broken down so you know where to focus.</p>
      </div>

      {isError && <p className="mb-6 text-sm text-rose-300">Could not load your progress. Refresh to try again.</p>}

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Overall accuracy" value={profile.questionsAnswered ? `${overall}%` : "–"} />
        <Stat label="Reading accuracy" value={profile.readingAnswered ? `${pct(profile.readingCorrect, profile.readingAnswered)}%` : "–"} />
        <Stat label="Math accuracy" value={profile.mathAnswered ? `${pct(profile.mathCorrect, profile.mathAnswered)}%` : "–"} />
        <Stat label="Avg. time per answer" value={seconds} />
      </div>

      <Card className="mb-6" title="Accuracy, last 30 days">
        {progress ? <AccuracyChart daily={progress.daily} /> : <p className="text-sm text-white/50">Loading...</p>}
      </Card>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card title="Reading topics">
          <TopicBars topics={reading} empty="No Reading answers yet. Set your focus to Reading or Both in Settings." />
        </Card>
        <Card title="Math topics">
          <TopicBars topics={math} empty="No Math answers yet. Set your focus to Math or Both in Settings." />
        </Card>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card title="Recent game scores">
          {progress ? <ScoreChart scores={progress.scores} /> : <p className="text-sm text-white/50">Loading...</p>}
        </Card>
        <Card title="Activity, last 12 weeks">
          {progress ? <Heatmap activity={progress.activity} /> : <p className="text-sm text-white/50">Loading...</p>}
          <p className="mt-3 text-xs text-white/45">Longest streak: {profile.longestStreak} days. Longest combo: {profile.longestCombo}. Lines cleared: {profile.totalLinesCleared.toLocaleString()}.</p>
        </Card>
      </div>

      <Card title="Achievements" action={<span className="text-sm text-white/55">{unlocked} of {progress?.achievements.length ?? 0} unlocked</span>}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {progress?.achievements.map((a) => (
            <div key={a.slug} data-unlocked={a.unlockedAt ? "true" : "false"} className={`flex gap-3 rounded-xl border p-4 ${a.unlockedAt ? "border-scheme-accent bg-scheme-accent-10" : "border-white/10 bg-white/5 opacity-70"}`}>
              {a.unlockedAt ? <Award className="mt-0.5 h-5 w-5 shrink-0 text-scheme-accent" /> : <Lock className="mt-0.5 h-5 w-5 shrink-0 text-white/40" />}
              <div>
                <p className="font-medium">{a.name}</p>
                <p className="text-xs leading-relaxed text-white/55">{a.description}</p>
                <p className="mt-1 text-xs text-white/40">{a.unlockedAt ? `Unlocked ${new Date(a.unlockedAt).toLocaleDateString()}` : `+${a.xpReward} XP`}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <p className="mt-6 text-sm text-white/50">Want more data? <Link href="/play" className="text-scheme-accent hover:underline">Play a few more rounds</Link>.</p>
    </AppShell>
  );
}
