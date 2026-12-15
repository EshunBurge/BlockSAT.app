import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { CtaBand } from "@/components/site/CtaBand";

export const metadata: Metadata = { title: "About", description: "Why BlockSAT exists and what it is trying to do for students preparing for the SAT." };

export default function AboutPage() {
  return (
    <>
      <PageHero title="Practice works when you come back to it." intro="Most students know they should practice, and most stop after a few sessions. BlockSAT is built to fix that." />
      <div className="site-prose mx-auto max-w-3xl px-5 pb-24 md:px-8">
        <p>Worksheets are easy to put off. Games are not. BlockSAT puts the two together so that each practice question is the thing that moves the game forward.</p>
        <p>The loop is deliberately small: one question, one set of pieces, one board. That keeps a session short enough to fit between other things, and the streaks and daily challenges give you a reason to return tomorrow.</p>
        <p>We also think students should see their own progress clearly. The dashboard shows what is improving and what is not, by topic, so practice time goes where it helps most.</p>
        <p>Our rule for the questions themselves is simple: they have to be correct, and they have to teach. That is why every Math answer is checked a second way before you see it. You can read how it works on <a href="/how-we-write-questions" className="text-scheme-accent hover:underline">How we write questions</a>.</p>
        <p>BlockSAT is an independent project and is not affiliated with or endorsed by the College Board. All questions are original practice material.</p>
      </div>
      <CtaBand />
    </>
  );
}
