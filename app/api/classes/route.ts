import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { MAX_CLASSES_PER_OWNER, uniqueCode } from "@/lib/classes";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const [owned, joined] = await Promise.all([
    prisma.classroom.findMany({
      where: { ownerId: session.userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, code: true, _count: { select: { members: true } } },
    }),
    prisma.classMember.findMany({
      where: { profileId: session.userId },
      orderBy: { joinedAt: "desc" },
      select: { classroom: { select: { id: true, name: true, owner: { select: { username: true } } } } },
    }),
  ]);
  return NextResponse.json({
    owned: owned.map((c) => ({ id: c.id, name: c.name, code: c.code, memberCount: c._count.members })),
    joined: joined.map((m) => ({ id: m.classroom.id, name: m.classroom.name, ownerName: m.classroom.owner.username })),
  });
}

const createSchema = z.object({ name: z.string().trim().min(2, "Give the class a name.").max(60, "Keep the name under 60 characters.") });

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const count = await prisma.classroom.count({ where: { ownerId: session.userId } });
  if (count >= MAX_CLASSES_PER_OWNER) return NextResponse.json({ error: `You can run up to ${MAX_CLASSES_PER_OWNER} classes.` }, { status: 400 });

  const created = await prisma.classroom.create({ data: { name: parsed.data.name, ownerId: session.userId, code: await uniqueCode() } });
  return NextResponse.json({ class: { id: created.id, name: created.name, code: created.code } }, { status: 201 });
}
