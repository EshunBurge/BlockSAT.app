import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import type { ClassDetail, RosterRow } from "@/lib/classes";

const DAY = 86_400_000;
const pct = (c: number, a: number) => (a > 0 ? Math.round((c / a) * 100) : null);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { id } = await params;

  const cls = await prisma.classroom.findUnique({
    where: { id },
    select: {
      id: true, name: true, code: true, ownerId: true,
      members: {
        orderBy: { joinedAt: "asc" },
        select: {
          joinedAt: true,
          profile: { select: { id: true, username: true, level: true, streak: true, questionsAnswered: true, correctAnswers: true, readingAnswered: true, readingCorrect: true, mathAnswered: true, mathCorrect: true, lastPlayedAt: true } },
        },
      },
    },
  });
  // Same response for "missing" and "not yours", so ids cannot be probed.
  if (!cls || cls.ownerId !== session.userId) return NextResponse.json({ error: "Class not found." }, { status: 404 });

  const memberIds = cls.members.map((m) => m.profile.id);
  const since = new Date(Date.now() - 30 * DAY);
  const weekAgo = new Date(Date.now() - 7 * DAY);
  const responses = memberIds.length
    ? await prisma.questionResponse.findMany({
        where: { profileId: { in: memberIds }, createdAt: { gte: since } },
        select: { profileId: true, correct: true, createdAt: true, question: { select: { subject: true, readingTopic: true, mathTopic: true } } },
      })
    : [];

  const week = new Map<string, number>();
  const latest = new Map<string, Date>();
  const topics = new Map<string, { key: string; subject: "READING" | "MATH"; answered: number; correct: number }>();
  let weekCorrect = 0;
  let weekTotal = 0;
  for (const r of responses) {
    if (!latest.has(r.profileId) || r.createdAt > latest.get(r.profileId)!) latest.set(r.profileId, r.createdAt);
    if (r.createdAt >= weekAgo) {
      week.set(r.profileId, (week.get(r.profileId) ?? 0) + 1);
      weekTotal++;
      if (r.correct) weekCorrect++;
    }
    const key = r.question.readingTopic ?? r.question.mathTopic;
    if (!key) continue;
    const t = topics.get(key) ?? { key, subject: r.question.subject, answered: 0, correct: 0 };
    t.answered++;
    if (r.correct) t.correct++;
    topics.set(key, t);
  }

  const members: RosterRow[] = cls.members.map(({ joinedAt, profile: p }) => ({
    profileId: p.id,
    username: p.username,
    level: p.level,
    streak: p.streak,
    questionsAnswered: p.questionsAnswered,
    accuracy: pct(p.correctAnswers, p.questionsAnswered),
    readingAccuracy: pct(p.readingCorrect, p.readingAnswered),
    mathAccuracy: pct(p.mathCorrect, p.mathAnswered),
    weekAnswered: week.get(p.id) ?? 0,
    // Answering questions counts as activity even when no game has been finished yet.
    lastPlayedAt: [p.lastPlayedAt, latest.get(p.id)].filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0]?.toISOString() ?? null,
    joinedAt: joinedAt.toISOString(),
  }));

  const body: ClassDetail = {
    id: cls.id,
    name: cls.name,
    code: cls.code,
    members,
    summary: {
      students: members.length,
      activeThisWeek: members.filter((m) => m.weekAnswered > 0).length,
      weekAnswered: weekTotal,
      accuracy: pct(weekCorrect, weekTotal),
    },
    topics: [...topics.values()],
  };
  return NextResponse.json(body);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { id } = await params;
  const res = await prisma.classroom.deleteMany({ where: { id, ownerId: session.userId } });
  if (res.count === 0) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
