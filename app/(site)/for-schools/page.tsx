import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "For schools", description: "How teachers and schools can use BlockSAT today, and what classroom tools are planned." };

const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@blocksat.app";

export default function SchoolsPage() {
  return (
    <>
      <PageHero title="BlockSAT for teachers and schools" intro="Short, low-pressure SAT practice that students choose to keep doing. Here is what works today and what we are building next." />
      <div className="mx-auto max-w-3xl space-y-10 px-5 pb-24 md:px-8">
        <section>
          <h2 className="text-xl font-semibold">Available now</h2>
          <ul className="mt-4 space-y-3 text-white/70">
            <li className="border-t border-white/15 pt-3"><span className="font-medium text-white">Free student accounts.</span> Each student keeps their own progress, streak and scores.</li>
            <li className="border-t border-white/15 pt-3"><span className="font-medium text-white">Classes with a join code.</span> Create a class, share the six-character code, and see each student&apos;s accuracy, streak and weekly activity, plus the topics the whole class finds hardest. Export the roster to CSV.</li>
            <li className="border-t border-white/15 pt-3"><span className="font-medium text-white">Students agree before sharing.</span> Joining shows exactly what the teacher will see, which is a username and practice stats and never an email or password, and students can leave at any time.</li>
            <li className="border-t border-white/15 pt-3"><span className="font-medium text-white">Topic-level feedback.</span> Students see which Reading and Math topics are strong and which need work.</li>
            <li className="border-t border-white/15 pt-3"><span className="font-medium text-white">Verified questions with explanations.</span> Every Math answer is checked twice, and each question explains the common mistakes.</li>
            <li className="border-t border-white/15 pt-3"><span className="font-medium text-white">Works on any device with a browser.</span> It runs on phones, Chromebooks and laptops, and can be installed as an app.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-semibold">Planned for classrooms</h2>
          <p className="mt-3 leading-relaxed text-white/70">Assigned practice sets, due dates and per-student detail pages are on our roadmap and are not available yet. If you would use them, tell us how your class would run, because that shapes what we build first.</p>
        </section>
        <section className="glass-card rounded-2xl p-6">
          <h2 className="text-lg font-semibold">Tell us about your class</h2>
          <p className="mt-2 text-white/70">Email us with your grade level, class size and what you would want to see as a teacher.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button nativeButton={false} render={<a href={`mailto:${EMAIL}?subject=BlockSAT%20for%20my%20class`} />} className="btn-brand btn-glow hover:opacity-90">Email {EMAIL}</Button>
            <Button nativeButton={false} render={<Link href="/roadmap" />} variant="ghost" className="text-white hover:bg-white/10 hover:text-white">See the roadmap</Button>
          </div>
        </section>
      </div>
    </>
  );
}
