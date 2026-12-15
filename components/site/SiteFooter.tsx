import Link from "next/link";
import { LogoWordmark } from "@/components/shared/Logo";

const COLUMNS = [
  { title: "Product", links: [["Features", "/features"], ["How it works", "/how-it-works"], ["How we write questions", "/how-we-write-questions"], ["Create account", "/signup"], ["Log in", "/login"]] },
  { title: "Company", links: [["About", "/about"], ["For schools", "/for-schools"], ["Changelog", "/changelog"], ["Roadmap", "/roadmap"], ["Brand", "/brand"], ["FAQ", "/faq"], ["Contact", "/contact"]] },
  { title: "Legal", links: [["Terms of Service", "/legal/terms"], ["Privacy Policy", "/legal/privacy"]] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 px-5 py-12 text-sm text-white/60 md:px-8">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <LogoWordmark height={24} />
          <p className="mt-4 max-w-xs leading-relaxed">SAT practice that plays like a puzzle game. Study, stack, score.</p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <h2 className="mb-3 font-semibold text-white">{c.title}</h2>
            <ul className="flex flex-col gap-2">
              {c.links.map(([label, href]) => (
                <li key={href}><Link href={href} className="hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-10 max-w-6xl border-t border-white/10 pt-6">© 2026 BlockSAT. SAT is a registered trademark of the College Board, which is not affiliated with this site.</p>
    </footer>
  );
}
