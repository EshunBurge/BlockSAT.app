import Link from "next/link";
import { Button } from "@/components/ui/button";
import { HeroBoard } from "@/components/site/HeroBoard";
import { CtaBand } from "@/components/site/CtaBand";

const STEPS = [
  { title: "Answer", body: "Each turn starts with one SAT-style Reading or Math question." },
  { title: "Earn pieces", body: "A correct answer gives you three new pieces. A miss shows the explanation, then you try again." },
  { title: "Clear lines", body: "Fill rows and columns to score. Combos and streaks turn into XP." },
];

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-16 md:grid-cols-[1.1fr_0.9fr] md:px-8 md:pt-28">
        <div>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight md:text-6xl">
            SAT practice you actually want to keep playing.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/70">
            Answer a question to earn your next pieces, then stack them on the board. Studying is how you move forward.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button nativeButton={false} render={<Link href="/signup" />} size="lg" className="btn-brand btn-glow hover:opacity-90">Create free account</Button>
            <Button nativeButton={false} render={<Link href="/how-it-works" />} size="lg" variant="ghost" className="text-white hover:bg-white/10 hover:text-white">See how it works</Button>
          </div>
        </div>
        <HeroBoard />
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24 md:px-8">
        <h2 className="max-w-xl text-2xl font-bold md:text-3xl">One loop, repeated until the material sticks.</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t border-white/20 pt-5">
              <span className="text-sm text-scheme-accent">Step {i + 1}</span>
              <h3 className="mt-1 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-white/65">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24 md:px-8">
        <div className="grid gap-10 md:grid-cols-2 md:items-end">
          <div>
            <h2 className="text-2xl font-bold md:text-3xl">See exactly where you stand.</h2>
            <p className="mt-4 max-w-md leading-relaxed text-white/70">
              Your dashboard tracks accuracy over time, every Reading and Math topic, your streak and your best scores, so you know what to practice next.
            </p>
          </div>
          <div className="md:text-right">
            <Link href="/features" className="text-scheme-accent hover:underline">Browse all features</Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
