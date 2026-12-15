import Link from "next/link";
import { Button } from "@/components/ui/button";

export function CtaBand({ title = "Ready for your first board?", note = "Free to use. No card needed." }: { title?: string; note?: string }) {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-24 md:px-8">
      <div className="glass-card flex flex-col items-start justify-between gap-6 rounded-3xl p-8 md:flex-row md:items-center md:p-12">
        <div>
          <h2 className="text-2xl font-bold md:text-3xl">{title}</h2>
          <p className="mt-2 text-white/65">{note}</p>
        </div>
        <Button nativeButton={false} render={<Link href="/signup" />} size="lg" className="btn-brand btn-glow shrink-0 hover:opacity-90">Create your account</Button>
      </div>
    </section>
  );
}
