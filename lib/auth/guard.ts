import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

/** Server-side gate for signed-in areas. The proxy only checks that a cookie exists; this verifies it. */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Keeps signed-in people out of the login and signup screens. */
export async function redirectIfSignedIn() {
  const session = await getSession();
  if (session) redirect("/dashboard");
}
