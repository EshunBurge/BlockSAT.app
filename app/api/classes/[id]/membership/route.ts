import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

/** A student leaves a class; the teacher stops seeing their progress immediately. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { id } = await params;
  await prisma.classMember.deleteMany({ where: { classId: id, profileId: session.userId } });
  return NextResponse.json({ ok: true });
}
