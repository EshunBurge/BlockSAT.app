import { prisma } from "@/lib/db";

// No 0/O or 1/I/L, so a code read aloud or off a whiteboard is hard to mistype.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function makeCode(len = 6): string {
  let out = "";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

export const normalizeCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);

export async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const code = makeCode();
    if (!(await prisma.classroom.findUnique({ where: { code }, select: { id: true } }))) return code;
  }
  throw new Error("Could not allocate a class code.");
}

export const MAX_CLASSES_PER_OWNER = 20;
export const MAX_MEMBERS_PER_CLASS = 200;

export interface RosterRow {
  profileId: string;
  username: string;
  level: number;
  streak: number;
  questionsAnswered: number;
  accuracy: number | null;
  readingAccuracy: number | null;
  mathAccuracy: number | null;
  weekAnswered: number;
  lastPlayedAt: string | null;
  joinedAt: string;
}

export interface ClassDetail {
  id: string;
  name: string;
  code: string;
  members: RosterRow[];
  summary: { students: number; activeThisWeek: number; weekAnswered: number; accuracy: number | null };
  topics: { key: string; subject: "READING" | "MATH"; answered: number; correct: number }[];
}
