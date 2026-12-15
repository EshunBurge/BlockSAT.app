import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoWordmark } from "@/components/shared/Logo";
import { getSession } from "@/lib/auth/session";

export const SITE_NAV = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/for-schools", label: "For schools" },
  { href: "/about", label: "About" },
];

export async function SiteHeader() {
  const session = await getSession();
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/25 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 md:px-8">
        <Link href="/" aria-label="BlockSAT home"><LogoWordmark height={26} /></Link>

        <nav aria-label="Main" className="hidden items-center gap-7 text-sm text-white/70 md:flex">
          {SITE_NAV.map((n) => (
            <Link key={n.href} href={n.href} className="transition hover:text-white">{n.label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <Button nativeButton={false} render={<Link href="/dashboard" />} className="btn-brand btn-glow hover:opacity-90">Open dashboard</Button>
          ) : (
            <>
              <Button nativeButton={false} render={<Link href="/login" />} variant="ghost" className="hidden text-white hover:bg-white/10 hover:text-white sm:inline-flex">Log in</Button>
              <Button nativeButton={false} render={<Link href="/signup" />} className="btn-brand btn-glow hover:opacity-90">Create account</Button>
            </>
          )}
          <details className="relative md:hidden">
            <summary aria-label="Menu" className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg bg-white/10 [&::-webkit-details-marker]:hidden">
              <Menu className="h-5 w-5" />
            </summary>
            <div className="absolute right-0 top-11 w-48 rounded-xl border border-white/15 bg-[#12100c] p-2 shadow-xl">
              {SITE_NAV.map((n) => (
                <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10">{n.label}</Link>
              ))}
              {!session && <Link href="/login" className="block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/10">Log in</Link>}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
