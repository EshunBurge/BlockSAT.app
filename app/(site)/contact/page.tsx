import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with the BlockSAT team." };

const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@blocksat.app";

export default function ContactPage() {
  return (
    <>
      <PageHero title="Contact us" intro="Questions, bug reports and ideas are all welcome." />
      <div className="mx-auto max-w-3xl space-y-4 px-5 pb-24 md:px-8">
        <div className="glass-card rounded-2xl p-6">
          <h2 className="font-semibold">Email</h2>
          <p className="mt-2 text-white/70">
            Write to <a className="text-scheme-accent hover:underline" href={`mailto:${EMAIL}`}>{EMAIL}</a>. Include your username if the message is about your account.
          </p>
        </div>
        <div className="glass-card rounded-2xl p-6">
          <h2 className="font-semibold">Before you write</h2>
          <p className="mt-2 text-white/70">
            Many answers are on the <Link href="/faq" className="text-scheme-accent hover:underline">FAQ</Link>. If you are locked out, use <Link href="/forgot-password" className="text-scheme-accent hover:underline">Forgot password</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
