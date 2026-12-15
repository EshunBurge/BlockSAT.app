import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { CtaBand } from "@/components/site/CtaBand";
import { GENERATORS, MATH_TOPICS } from "@/lib/questions/engine";
import { READING_PASSAGES } from "@/lib/questions/reading-data";
import { READING_TOPICS } from "@/lib/questions/reading";

export const metadata: Metadata = {
  title: "How we write questions",
  description: "How BlockSAT creates and checks its practice questions, and how it chooses what you see next.",
};

export default function MethodPage() {
  const templates = GENERATORS.length;
  const passages = READING_PASSAGES.length;
  const sections = [
    {
      title: "Math questions are built backward from the answer",
      body: `Each of our ${templates} Math templates starts from a chosen answer and constructs the problem around it, so there is always exactly one clean solution. Numbers are randomized within a difficulty level, which means the same template produces thousands of different questions across ${MATH_TOPICS.length} topics.`,
    },
    {
      title: "Every answer is checked a second way",
      body: "Before a Math question reaches you, the answer is recomputed by an independent route, such as a brute-force search or an exact substitution. If the two results disagree, the question is thrown away. A wrong answer key is the worst thing a practice question can have, so we do not trust a single calculation.",
    },
    {
      title: "Wrong choices are real mistakes",
      body: "Distractors are not random numbers. Each one comes from a mistake students actually make, such as forgetting to reverse an inequality or averaging instead of adding rates. When you miss a question, the explanation names the slip that leads to the choice you picked.",
    },
    {
      title: `Reading uses ${passages} original passages`,
      body: `Our Reading passages are written in-house, not copied from any test or publisher. Each supports questions across ${READING_TOPICS.length} skills: main idea, author's purpose, vocabulary in context, inference, evidence and command of evidence. Quotations in the evidence questions are checked against the passage text automatically.`,
    },
    {
      title: "What you see next depends on how you are doing",
      body: "BlockSAT keeps a rating for each skill and aims for questions you will get right about seven times in ten, which is hard enough to learn from without being discouraging. Skills you miss come back with fresh numbers after a few questions, then after a longer gap. You will not see a question you answered recently.",
    },
    {
      title: "What this is not",
      body: "These are original practice questions in the style of the SAT. They are not official test questions, and BlockSAT is not affiliated with the College Board. Practice here to build skills, then use official materials to learn the exact test format.",
    },
  ];
  return (
    <>
      <PageHero title="How we write and choose questions" intro="Practice is only useful if the questions are correct and well matched to you. Here is what we do about both." />
      <div className="mx-auto max-w-3xl px-5 pb-16 md:px-8">
        {sections.map((s) => (
          <section key={s.title} className="border-t border-white/15 py-8">
            <h2 className="text-xl font-semibold">{s.title}</h2>
            <p className="mt-3 leading-relaxed text-white/70">{s.body}</p>
          </section>
        ))}
      </div>
      <CtaBand />
    </>
  );
}
