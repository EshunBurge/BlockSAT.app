import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { CtaBand } from "@/components/site/CtaBand";

export const metadata: Metadata = { title: "How it works", description: "How a BlockSAT turn works, how XP and levels are earned, and how your progress is tracked." };

const STEPS = [
  { title: "Create an account", body: "Sign up with your email and pick a username. Your progress, streak and scores are saved to your account, so you can pick up on any device." },
  { title: "Choose what to practice", body: "Set a focus of Reading, Math or both, and a difficulty, in Settings. You can change them whenever you like." },
  { title: "Answer to earn pieces", body: "Each turn begins with a question. A correct answer deals three pieces. If you miss, you see the explanation and try another question." },
  { title: "Stack and clear", body: "Place pieces on the 8x8 board. Completed rows and columns clear and score points, and clearing several at once builds a combo." },
  { title: "Earn XP and level up", body: "Correct answers, line clears and combos earn XP. Levels unlock new themes, piece skins and avatars." },
  { title: "Review your progress", body: "The dashboard shows accuracy over time, your strongest and weakest topics, and what to practice next." },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero title="How BlockSAT works" intro="A turn takes about a minute. Here is what happens from sign-up to your first level." />
      <ol className="mx-auto max-w-3xl px-5 pb-24 md:px-8">
        {STEPS.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-white/15 py-7">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-scheme-accent-15 text-sm font-semibold text-scheme-accent">{i + 1}</span>
            <div>
              <h2 className="text-xl font-semibold">{s.title}</h2>
              <p className="mt-2 leading-relaxed text-white/70">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <CtaBand />
    </>
  );
}
