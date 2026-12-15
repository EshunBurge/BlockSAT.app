"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/shared/AppShell";
import { Card } from "@/components/progress/Card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/hooks/useProfile";
import { previewClass, useClasses, useCreateClass, useJoinClass, useLeaveClass } from "@/hooks/useClasses";
import { Users } from "lucide-react";

function JoinCard({ initialCode }: { initialCode: string }) {
  const [code, setCode] = useState(initialCode);
  const [looked, setLooked] = useState(initialCode);
  const join = useJoinClass();
  const { data: me } = useProfile();
  const preview = useQuery({ queryKey: ["class-preview", looked], queryFn: () => previewClass(looked), enabled: looked.length >= 4, retry: false });

  return (
    <Card title="Join a class">
      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          join.reset();
          setLooked(code.trim());
        }}
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="class-code">Class code from your teacher</Label>
          <Input id="class-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. K7M2QX" maxLength={12} autoComplete="off" className="border-white/20 bg-white/10 uppercase tracking-widest text-white placeholder:text-white/40" />
        </div>
        <Button type="submit" variant="outline" className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white">Look up class</Button>
      </form>

      {preview.isError && <p className="mt-3 text-sm text-red-300">{(preview.error as Error).message}</p>}
      {preview.data && !join.isSuccess && (
        <div className="mt-4 rounded-xl border border-white/15 bg-white/5 p-4 text-sm">
          <p className="font-semibold">{preview.data.class.name}</p>
          <p className="text-white/60">Run by {preview.data.class.ownerName}</p>
          <p className="mt-3 leading-relaxed text-white/70">
            If you join, {preview.data.class.ownerName} will be able to see your username, level, streak, accuracy and how many questions you answer. They cannot see your email or your password.{me ? <> Your username is <span className="font-semibold text-white">{me.username}</span>; you can change it in <Link href="/settings" className="text-scheme-accent hover:underline">Settings</Link> before you join.</> : null} You can leave at any time.
          </p>
          {preview.data.class.isOwner ? (
            <p className="mt-3 text-white/60">You run this class, so there is nothing to join.</p>
          ) : (
            <Button className="mt-4 btn-brand btn-glow hover:opacity-90" disabled={join.isPending} onClick={() => join.mutate(looked)}>
              {join.isPending ? "Joining..." : "Join and share my progress"}
            </Button>
          )}
          {join.isError && <p className="mt-3 text-red-300">{(join.error as Error).message}</p>}
        </div>
      )}
      {join.isSuccess && <p role="status" className="mt-4 text-sm text-emerald-300">You joined {join.data.class.name}.</p>}
    </Card>
  );
}

function ClassesInner() {
  const params = useSearchParams();
  const { data, isLoading } = useClasses();
  const create = useCreateClass();
  const leave = useLeaveClass();
  const [name, setName] = useState("");

  return (
    <AppShell>
      <div className="mb-8">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Users className="h-6 w-6 text-scheme-accent" />Classes</h1>
        <p className="text-white/60">Practice with a class, or run one for your students.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <JoinCard initialCode={(params.get("code") ?? "").toUpperCase()} />

        <Card title="Run a class">
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate(name, { onSuccess: () => setName("") });
            }}
          >
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="class-name">Class name</Label>
              <Input id="class-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Period 3 SAT prep" maxLength={60} className="border-white/20 bg-white/10 text-white placeholder:text-white/40" />
            </div>
            <Button type="submit" disabled={create.isPending || name.trim().length < 2} className="btn-brand btn-glow hover:opacity-90">Create class</Button>
          </form>
          {create.isError && <p className="mt-3 text-sm text-red-300">{(create.error as Error).message}</p>}
          <p className="mt-3 text-xs leading-relaxed text-white/50">You get a code to share. Students who join agree to let you see their progress.</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Classes you run">
          {isLoading && <p className="text-sm text-white/50">Loading...</p>}
          {data?.owned.length === 0 && <p className="text-sm text-white/50">You have not created a class yet.</p>}
          <ul className="flex flex-col gap-3">
            {data?.owned.map((c) => (
              <li key={c.id}>
                <Link href={`/classes/${c.id}`} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 transition hover:bg-white/10">
                  <span>
                    <span className="block font-medium">{c.name}</span>
                    <span className="text-xs text-white/50">{c.memberCount} student{c.memberCount === 1 ? "" : "s"}</span>
                  </span>
                  <span className="rounded-md bg-white/10 px-2 py-1 font-mono text-sm tracking-widest">{c.code}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Classes you have joined">
          {data?.joined.length === 0 && <p className="text-sm text-white/50">You have not joined a class.</p>}
          <ul className="flex flex-col gap-3">
            {data?.joined.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
                <span>
                  <span className="block font-medium">{c.name}</span>
                  <span className="text-xs text-white/50">Run by {c.ownerName}</span>
                </span>
                <Button variant="ghost" size="sm" className="text-white/70 hover:bg-white/10 hover:text-white" disabled={leave.isPending} onClick={() => leave.mutate(c.id)}>Leave</Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}

export default function ClassesPage() {
  return (
    <Suspense fallback={null}>
      <ClassesInner />
    </Suspense>
  );
}
