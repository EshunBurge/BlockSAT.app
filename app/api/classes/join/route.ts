import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { MAX_MEMBERS_PER_CLASS, normalizeCode } from "@/lib/classes";

const schema = z.object({ code: z.string().min(4).max(24) });

/** GET previews a class by code (name and teacher only) so the student can see who they are about to share with. */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const code = normalizeCode(req.nextUrl.searchParams.get("code") ?? "");
  const cls = code ? await prisma.classroom.findUnique({ where: { code }, select: { id: true, name: true, ownerId: true, owner: { select: { username: true } } } }) : null;
  if (!cls) return NextResponse.json({ error: "No class has that code. Check it and try again." }, { status: 404 });
  return NextResponse.json({ class: { name: cls.name, ownerName: cls.owner.username, isOwner: cls.ownerId === session.userId } });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a class code." }, { status: 400 });

  const cls = await prisma.classroom.findUnique({ where: { code: normalizeCode(parsed.data.code) }, select: { id: true, name: true, ownerId: true, _count: { select: { members: true } } } });
  if (!cls) return NextResponse.json({ error: "No class has that code. Check it and try again." }, { status: 404 });
  if (cls.ownerId === session.userId) return NextResponse.json({ error: "You run this class, so you can't join it as a student." }, { status: 400 });
  if (cls._count.members >= MAX_MEMBERS_PER_CLASS) return NextResponse.json({ error: "This class is full." }, { status: 400 });

  await prisma.classMember.upsert({
    where: { classId_profileId: { classId: cls.id, profileId: session.userId } },
    update: {},
    create: { classId: cls.id, profileId: session.userId },
  });
  return NextResponse.json({ ok: true, class: { id: cls.id, name: cls.name } });
}
