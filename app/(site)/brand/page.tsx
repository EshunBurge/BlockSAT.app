import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";

export const metadata: Metadata = { title: "Brand", description: "BlockSAT logo files, colors and usage guidelines." };

const COLORS = [
  { name: "Sand", hex: "#f3cd97" },
  { name: "Gold", hex: "#e6b170" },
  { name: "Amber", hex: "#cf9a5c" },
  { name: "Bronze", hex: "#a97a45" },
  { name: "Umber", hex: "#8a6136" },
];

export default function BrandPage() {
  return (
    <>
      <PageHero title="Brand" intro="Using the BlockSAT name or logo in an article, a class page or a post? Here is what you need." />
      <div className="mx-auto max-w-3xl space-y-12 px-5 pb-24 md:px-8">
        <section>
          <h2 className="text-xl font-semibold">Logo</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="glass-card flex flex-col items-center gap-4 rounded-2xl p-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="BlockSAT wordmark" className="h-10 object-contain" />
              <a href="/logo.png" download className="text-sm text-scheme-accent hover:underline">Download wordmark</a>
            </div>
            <div className="glass-card flex flex-col items-center gap-4 rounded-2xl p-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-icon.png" alt="BlockSAT icon" className="h-10 object-contain" />
              <a href="/logo-icon.png" download className="text-sm text-scheme-accent hover:underline">Download icon</a>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/60">Use the logo on dark backgrounds. Leave clear space around it equal to the height of one block in the icon, and do not stretch, recolor or add effects.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold">Colors</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {COLORS.map((c) => (
              <div key={c.hex}>
                <div className="h-16 rounded-lg border border-white/10" style={{ background: c.hex }} />
                <p className="mt-2 text-sm font-medium">{c.name}</p>
                <p className="text-xs text-white/50">{c.hex}</p>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-xl font-semibold">Naming</h2>
          <p className="mt-3 leading-relaxed text-white/70">Write the name as BlockSAT, one word with a capital B, S, A and T. BlockSAT is independent and not affiliated with the College Board, so please do not describe it as an official SAT product.</p>
        </section>
      </div>
    </>
  );
}
