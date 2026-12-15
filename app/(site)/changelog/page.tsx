import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";

export const metadata: Metadata = { title: "Changelog", description: "What has shipped in BlockSAT, newest first." };

const ENTRIES = [
  {
    date: "December 14, 2026 (evening)",
    title: "Classes for teachers and study groups",
    items: [
      "Create a class and share a six-character code or invite link.",
      "Students see what will be shared before they join, and can leave whenever they want.",
      "Roster with accuracy, streak and weekly activity, a view of the topics the class finds hardest, and CSV export.",
    ],
  },
  {
    date: "December 14, 2026",
    title: "A full website, accounts and a progress dashboard",
    items: [
      "New public pages: Features, How it works, FAQ, About, For schools and Contact.",
      "Sign-in is required to play. Signed-out visits to app pages go to the login screen and return you afterward.",
      "Dashboard with a daily goal, streak reminder, weekly comparison, next unlock and a 12-week activity map.",
      "Progress page with 30-day accuracy, per-topic strengths, score history and achievements.",
      "Questions now adapt to each player: the hosted game picks the next skill and level from your history and avoids repeats.",
      "12 new Math question types and 10 new Reading passages.",
    ],
  },
  {
    date: "December 13, 2026",
    title: "Offline play, question lab and fairer piece dealing",
    items: [
      "Installable offline version of the game with daily challenge, review mode, themes and achievements.",
      "Question lab for generating printable worksheets with an answer key.",
      "Pieces are dealt so a hand can always be placed when the board allows it.",
      "Desktop app wrapper for Windows, macOS and Linux (in development).",
    ],
  },
  {
    date: "Earlier",
    title: "The question engine and security fixes",
    items: [
      "Math questions are generated from templates and verified by an independent second calculation.",
      "Scoring now rejects replayed or impossible game submissions.",
      "Development sign-in no longer works in production builds.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <>
      <PageHero title="Changelog" intro="What we have shipped, newest first." />
      <div className="mx-auto max-w-3xl space-y-12 px-5 pb-24 md:px-8">
        {ENTRIES.map((e) => (
          <article key={e.date} className="border-t border-white/15 pt-6">
            <p className="text-sm text-scheme-accent">{e.date}</p>
            <h2 className="mt-1 text-xl font-semibold">{e.title}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-white/70 marker:text-white/30">
              {e.items.map((i) => <li key={i}>{i}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </>
  );
}
