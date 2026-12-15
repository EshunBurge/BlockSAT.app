export function PageHero({ title, intro }: { title: string; intro: string }) {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-10 pt-16 md:pt-24">
      <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">{title}</h1>
      <p className="mt-5 text-lg leading-relaxed text-white/70">{intro}</p>
    </section>
  );
}
