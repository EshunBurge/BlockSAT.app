import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";

export const metadata: Metadata = { title: "Roadmap", description: "What BlockSAT plans to build next. Plans can change." };

const COLUMNS = [
  {
    title: "Next",
    items: ["Email and in-app reminders to protect a streak", "Practice sets focused on one topic", "A larger bank of Reading passages", "Explanations that link to the skill being tested"],
  },
  {
    title: "Later",
    items: ["Assigned practice sets and due dates for classes", "Study groups and friend leaderboards", "iPhone and Android apps", "Full-length timed practice sections"],
  },
  {
    title: "Exploring",
    items: ["Parent progress summaries", "Practice for other tests", "Audio read-aloud for Reading passages"],
  },
];

export default function RoadmapPage() {
  return (
    <>
      <PageHero title="Roadmap" intro="What we are planning to build. This is a plan, not a promise: priorities change as we learn from students and teachers." />
      <div className="mx-auto grid max-w-6xl gap-6 px-5 pb-24 md:grid-cols-3 md:px-8">
        {COLUMNS.map((c) => (
          <section key={c.title} className="glass-card rounded-2xl p-6">
            <h2 className="mb-4 text-lg font-semibold text-scheme-accent">{c.title}</h2>
            <ul className="space-y-3 text-white/75">
              {c.items.map((i) => <li key={i} className="border-t border-white/10 pt-3 text-sm leading-relaxed">{i}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
