import type { Metadata } from "next";
import { BookOpen, Sigma, Trophy, Flame, Sparkles, LineChart, Blocks, CalendarCheck } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { CtaBand } from "@/components/site/CtaBand";

export const metadata: Metadata = { title: "Features", description: "Everything in BlockSAT: the puzzle game, SAT question practice, progress tracking, daily challenges and leaderboards." };

const GROUPS = [
  {
    heading: "The game",
    items: [
      { icon: Blocks, title: "Block-stacking board", body: "An 8x8 board, three pieces per turn, line clears and combo chains." },
      { icon: Sparkles, title: "Themes and skins", body: "Level up to unlock board themes and piece skins, and pick the look you like in Settings." },
    ],
  },
  {
    heading: "The studying",
    items: [
      { icon: BookOpen, title: "Reading practice", body: "Main idea, vocabulary, inference, evidence, author's purpose and command of evidence." },
      { icon: Sigma, title: "Math practice", body: "Algebra, advanced math, functions, geometry, data analysis, statistics and word problems." },
      { icon: CalendarCheck, title: "Explanations every time", body: "Every question explains why the right answer is right, so a miss teaches you something." },
    ],
  },
  {
    heading: "The progress",
    items: [
      { icon: LineChart, title: "Progress dashboard", body: "Accuracy over time, topic-by-topic strengths and weak spots, response speed and a 12-week activity map." },
      { icon: Flame, title: "Streaks and daily challenges", body: "Small daily goals keep your streak alive and pay out bonus XP." },
      { icon: Trophy, title: "Leaderboards and achievements", body: "Compare scores with other players and unlock badges as you hit milestones." },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <PageHero title="Everything you need to practice, nothing in the way." intro="BlockSAT pairs a real puzzle game with SAT-style questions, and keeps score of how you are improving." />
      <div className="mx-auto max-w-6xl space-y-16 px-5 pb-24 md:px-8">
        {GROUPS.map((g) => (
          <section key={g.heading}>
            <h2 className="mb-6 text-lg font-semibold text-scheme-accent">{g.heading}</h2>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {g.items.map((f) => (
                <div key={f.title} className="glass-card rounded-2xl p-6">
                  <f.icon className="mb-3 h-6 w-6 text-scheme-accent" />
                  <h3 className="mb-1.5 text-lg font-semibold">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-white/65">{f.body}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <CtaBand />
    </>
  );
}
