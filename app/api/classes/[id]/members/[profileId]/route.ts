import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

/** The class owner removes a student. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; profileId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { id, profileId } = await params;
  const owns = await prisma.classroom.findFirst({ where: { id, ownerId: session.userId }, select: { id: true } });
  if (!owns) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  await prisma.classMember.deleteMany({ where: { classId: id, profileId } });
  return NextResponse.json({ ok: true });
}
