"use client";

import Link from "next/link";
import { AppShell } from "@/components/shared/AppShell";
import { useProfile } from "@/hooks/useProfile";
import { useDailyChallenges } from "@/hooks/useDailyChallenges";
import { useRecentGames } from "@/hooks/useRecentGames";
import { useProgress } from "@/hooks/useProgress";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, Delta } from "@/components/progress/Card";
import { Heatmap } from "@/components/progress/Heatmap";
import { levelFromXp, LEVEL_UNLOCKS } from "@/lib/game/leveling";
import { pct } from "@/lib/progress";
import { Play, Flame, Target, Trophy, ListChecks, LineChart, CalendarDays, Gift } from "lucide-react";

const DAILY_GOAL = 10;
const WEEKLY_ACTIVE_DAYS_GOAL = 5;

function Tile({ icon: Icon, label, value, note }: { icon: typeof Flame; label: string; value: string; note: React.ReactNode }) {
  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2 text-sm text-white/60"><Icon className="h-4 w-4 text-scheme-accent" />{label}</div>
      <p className="text-3xl font-bold" data-testid={`tile-${label.toLowerCase().replace(/\s+/g, "-")}`}>{value}</p>
      <p className="mt-1 text-xs">{note}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { data: profile } = useProfile();
  const { data: challenges } = useDailyChallenges();
  const { data: recentGames } = useRecentGames();
  const { data: progress } = useProgress();

  if (!profile) return <AppShell><div /></AppShell>;

  const { xpIntoLevel, xpForNext } = levelFromXp(profile.xp);
  const w = progress?.week;
  const accNow = w ? pct(w.correct, w.answered) : 0;
  const accPrev = w ? pct(w.prevCorrect, w.prevAnswered) : 0;

  const today = progress?.daily.at(-1)?.answered ?? 0;
  const activeDays = progress ? progress.activity.slice(-7).filter((d) => d.count > 0).length : 0;
  const atRisk = profile.streak > 0 && !!progress && today === 0;
  const nextUnlock = LEVEL_UNLOCKS.filter((u) => u.level > profile.level).sort((a, b) => a.level - b.level)[0];

  // Weakest topic with enough answers to mean something.
  const weak = progress?.topics.filter((t) => t.answered >= 3).sort((a, b) => pct(a.correct, a.answered) - pct(b.correct, b.answered))[0];

  return (
    <AppShell>
      <div className="mb-8 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {profile.username}</h1>
          <p className="text-white/60">Here is how your practice is going.</p>
        </div>
        <Button nativeButton={false} render={<Link href="/play" />} size="lg" className="btn-brand btn-glow hover:opacity-90">
          <Play className="mr-2 h-5 w-5" />Play now
        </Button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Tile icon={ListChecks} label="Answered this week" value={String(w?.answered ?? 0)} note={w ? <Delta now={w.answered} before={w.prevAnswered} /> : null} />
        <Tile icon={Target} label="Accuracy this week" value={w?.answered ? `${accNow}%` : "–"} note={w ? <Delta now={accNow} before={accPrev} unit=" pts" /> : null} />
        <Tile icon={Flame} label="Streak" value={`${profile.streak} day${profile.streak === 1 ? "" : "s"}`} note={<span className="text-white/50">Longest: {profile.longestStreak}</span>} />
        <Tile icon={Trophy} label="Best score" value={profile.highestScore.toLocaleString()} note={<span className="text-white/50">{profile.gamesPlayed} games played</span>} />
      </div>

      {atRisk && (
        <div role="status" className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-scheme-accent bg-scheme-accent-10 p-5 sm:flex-row sm:items-center">
          <p className="text-sm leading-relaxed"><span className="font-semibold">Your {profile.streak}-day streak ends tonight.</span> Answer one question before midnight to keep it.</p>
          <Button nativeButton={false} render={<Link href="/play" />} className="btn-brand btn-glow shrink-0 hover:opacity-90">Keep my streak</Button>
        </div>
      )}

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card title="Today" action={<CalendarDays className="h-4 w-4 text-white/40" />}>
          <p className="text-sm text-white/70" data-testid="today-count">{Math.min(today, DAILY_GOAL)} of {DAILY_GOAL} questions</p>
          <Progress value={(Math.min(today, DAILY_GOAL) / DAILY_GOAL) * 100} className="mt-2 h-2.5" />
          <p className="mt-3 text-xs text-white/50">
            {today >= DAILY_GOAL ? "Daily goal done. Anything more is a bonus." : `${DAILY_GOAL - today} more to hit today's goal.`} Active {activeDays} of {WEEKLY_ACTIVE_DAYS_GOAL} target days this week.
          </p>
        </Card>
        <Card title={`Level ${profile.level}`} action={<span className="text-sm text-white/55">{xpIntoLevel} / {xpForNext} XP</span>}>
          <Progress value={(xpIntoLevel / xpForNext) * 100} className="h-2.5" />
          <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-white/55">
            <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-scheme-accent" />
            {nextUnlock ? `Level ${nextUnlock.level} unlocks ${nextUnlock.name}. ${(xpForNext - xpIntoLevel).toLocaleString()} XP to level ${profile.level + 1}.` : "You have unlocked everything. Keep climbing the leaderboard."}
          </p>
        </Card>
        <Card title="Practice next">
          {weak ? (
            <p className="text-sm leading-relaxed text-white/75">
              <span className="font-semibold text-white">{weak.label}</span> is your weakest topic at {pct(weak.correct, weak.answered)}% over {weak.answered} questions. BlockSAT already serves it more often, and you can set your focus in{" "}
              <Link href="/settings" className="text-scheme-accent hover:underline">Settings</Link>.
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-white/60">Answer a few more questions and we will point out the topic to work on.</p>
          )}
        </Card>
      </div>

      <Card className="mb-6" title="Activity, last 12 weeks" action={<Link href="/progress" className="flex items-center gap-1.5 text-sm text-scheme-accent hover:underline"><LineChart className="h-4 w-4" />Full progress</Link>}>
        {progress ? <Heatmap activity={progress.activity} /> : <p className="text-sm text-white/50">Loading...</p>}
        <p className="mt-3 text-xs text-white/45">Each square is a day. Darker means more questions answered.</p>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Daily challenges">
          <div className="flex flex-col gap-4">
            {challenges?.map((c) => (
              <div key={c.id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium">{c.title}</span>
                  <span className="text-white/60">{Math.min(c.progress, c.target)}/{c.target}</span>
                </div>
                <p className="mb-1.5 text-xs text-white/50">{c.description}</p>
                <Progress value={(Math.min(c.progress, c.target) / c.target) * 100} className="h-2" />
              </div>
            ))}
            {!challenges?.length && <p className="text-sm text-white/50">No challenges today.</p>}
          </div>
        </Card>

        <Card title="Recent games">
          <div className="flex flex-col gap-3">
            {recentGames?.map((g) => (
              <div key={g.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
                <span>{new Date(g.startedAt).toLocaleDateString()}</span>
                <span className="font-semibold text-scheme-accent">{g.score.toLocaleString()} pts</span>
                <span className="text-white/50">{g.questionsCorrect}/{g.questionsTotal} correct</span>
              </div>
            ))}
            {recentGames?.length === 0 && <p className="text-sm text-white/50">No games yet. <Link href="/play" className="text-scheme-accent hover:underline">Start your first one</Link>.</p>}
            {!recentGames && <p className="text-sm text-white/50">Loading...</p>}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
