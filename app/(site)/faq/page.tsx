import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { CtaBand } from "@/components/site/CtaBand";

export const metadata: Metadata = { title: "FAQ", description: "Answers to common questions about BlockSAT accounts, questions, progress and privacy." };

const FAQS = [
  { q: "Is BlockSAT free?", a: "Yes. Creating an account and playing are free." },
  { q: "Why do I need an account?", a: "Your accuracy, streak, XP, scores and achievements are saved to your account. That is what makes the progress dashboard and leaderboards work, and it lets you continue on another device." },
  { q: "Are the questions real SAT questions?", a: "No. They are original practice questions written in the style of the SAT's Reading and Math sections, not College Board material." },
  { q: "How does BlockSAT choose my questions?", a: "It keeps a rating for each skill and picks questions you should get right about seven times in ten. Topics you miss come back with new numbers, and you will not see a question you answered recently. Read the details on How we write questions." },
  { q: "What happens when I answer wrong?", a: "You see the explanation for the right answer, then get a new question to earn your pieces." },
  { q: "How is my progress calculated?", a: "Every answer you give is recorded with whether it was correct and how long it took. The dashboard groups those answers by day and by topic." },
  { q: "Can I reset my password?", a: "Yes. Use Forgot password on the login page and follow the link we send you." },
  { q: "Does it work on my phone?", a: "Yes. The game and dashboard are built for phones, tablets and desktops." },
  { q: "How is my data used?", a: "See the Privacy Policy for what we store and why." },
];

export default function FaqPage() {
  return (
    <>
      <PageHero title="Frequently asked questions" intro="Can't find your answer? Use the contact page." />
      <div className="mx-auto max-w-3xl space-y-3 px-5 pb-24 md:px-8">
        {FAQS.map((f) => (
          <details key={f.q} className="glass-card rounded-2xl px-6 py-4">
            <summary className="cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden">{f.q}</summary>
            <p className="mt-3 leading-relaxed text-white/70">{f.a}</p>
          </details>
        ))}
      </div>
      <CtaBand />
    </>
  );
}
