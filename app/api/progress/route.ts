import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { TOPIC_LABELS, dayKey, type ProgressDTO, type TopicStat } from "@/lib/progress";

const DAY = 86_400_000;

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  // The browser sends its UTC offset (minutes, as from Date.getTimezoneOffset) so days line up with the viewer's calendar.
  const rawOffset = Number(new URL(req.url).searchParams.get("tz"));
  const offsetMin = Number.isFinite(rawOffset) && Math.abs(rawOffset) <= 14 * 60 ? rawOffset : 0;
  const local = (d: Date) => new Date(d.getTime() - offsetMin * 60_000);

  const now = new Date();
  const since = new Date(now.getTime() - 85 * DAY);

  const [responses, games, achievements, unlocked, topicRows] = await Promise.all([
    prisma.questionResponse.findMany({
      where: { profileId: session.userId, createdAt: { gte: since } },
      select: { correct: true, createdAt: true },
    }),
    prisma.gameSession.findMany({
      where: { profileId: session.userId, endedAt: { not: null } },
      orderBy: { startedAt: "desc" },
      take: 15,
      select: { score: true, startedAt: true },
    }),
    prisma.achievement.findMany({ orderBy: { xpReward: "asc" } }),
    prisma.userAchievement.findMany({ where: { profileId: session.userId } }),
    prisma.questionResponse.findMany({
      where: { profileId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 3000,
      select: { correct: true, responseMs: true, question: { select: { subject: true, readingTopic: true, mathTopic: true } } },
    }),
  ]);

  // Per-day buckets for the last 84 days.
  const buckets = new Map<string, { answered: number; correct: number }>();
  for (let i = 83; i >= 0; i--) buckets.set(dayKey(local(new Date(now.getTime() - i * DAY))), { answered: 0, correct: 0 });
  for (const r of responses) {
    const b = buckets.get(dayKey(local(r.createdAt)));
    if (b) {
      b.answered++;
      if (r.correct) b.correct++;
    }
  }
  const all = [...buckets.entries()];
  const activity = all.map(([date, b]) => ({ date, count: b.answered }));
  const daily = all.slice(-30).map(([date, b]) => ({ date, answered: b.answered, correct: b.correct }));

  const sum = (rows: typeof daily) => rows.reduce((a, d) => ({ answered: a.answered + d.answered, correct: a.correct + d.correct }), { answered: 0, correct: 0 });
  const thisWeek = sum(all.slice(-7).map(([date, b]) => ({ date, ...b })));
  const lastWeek = sum(all.slice(-14, -7).map(([date, b]) => ({ date, ...b })));

  // Per-topic stats across the most recent 3000 answers.
  const topicMap = new Map<string, TopicStat & { ms: number }>();
  let totalMs = 0;
  for (const r of topicRows) {
    const key = r.question.readingTopic ?? r.question.mathTopic;
    totalMs += r.responseMs;
    if (!key) continue;
    const t = topicMap.get(key) ?? { key, label: TOPIC_LABELS[key] ?? key, subject: r.question.subject, answered: 0, correct: 0, avgMs: 0, ms: 0 };
    t.answered++;
    if (r.correct) t.correct++;
    t.ms += r.responseMs;
    topicMap.set(key, t);
  }
  const topics: TopicStat[] = [...topicMap.values()].map(({ ms, ...t }) => ({ ...t, avgMs: Math.round(ms / t.answered) }));

  const unlockedAt = new Map(unlocked.map((u) => [u.achievementId, u.unlockedAt]));
  const body: ProgressDTO = {
    daily,
    activity,
    topics,
    scores: games.reverse().map((g) => ({ date: g.startedAt.toISOString(), score: g.score })),
    achievements: achievements.map((a) => ({
      slug: a.slug,
      name: a.name,
      description: a.description,
      icon: a.icon,
      xpReward: a.xpReward,
      unlockedAt: unlockedAt.get(a.id)?.toISOString() ?? null,
    })),
    week: { answered: thisWeek.answered, correct: thisWeek.correct, prevAnswered: lastWeek.answered, prevCorrect: lastWeek.correct },
    avgResponseMs: topicRows.length ? Math.round(totalMs / topicRows.length) : 0,
  };
  return NextResponse.json(body);
}
