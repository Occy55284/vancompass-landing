"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, X } from "lucide-react";
import Header from "@/components/Header";
import { Card } from "@/components/ui";
import { departments, pendingForManager } from "@/lib/mock";

// Screen 4: manager dashboard. Review cover, then approve or decline.
export default function ManagerDashboard() {
  const [decisions, setDecisions] = useState<Record<string, "Approved" | "Declined">>({});
  const [declining, setDeclining] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  function decide(ref: string, outcome: "Approved" | "Declined") {
    setDecisions((d) => ({ ...d, [ref]: outcome }));
    setDeclining(null);
    setReason("");
  }

  const awayToday = [2, 1, 1, 2, 0]; // fictional

  return (
    <>
      <Header role="manager" />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold">Manager dashboard · London Kitchen</h1>

        <Card>
          <h2 className="mb-3 font-semibold">Away today (against each team&apos;s limit)</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {departments.map((d, i) => {
              const full = awayToday[i] >= d.limit;
              return (
                <li
                  key={d.name}
                  className="rounded-lg border border-slate-200 p-3 dark:border-white/10"
                >
                  <p className="text-sm font-medium">{d.name}</p>
                  <p className="text-2xl font-bold">
                    {awayToday[i]} <span className="text-base font-normal">of {d.limit}</span>
                  </p>
                  {full && <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">At limit</p>}
                </li>
              );
            })}
          </ul>
          <Link href="/planner" className="mt-3 inline-block text-sm font-medium text-teal underline">
            Open the planner
          </Link>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">Requests waiting for you</h2>
          <ul className="divide-y divide-slate-200 dark:divide-white/10">
            {pendingForManager.map((r) => {
              const decision = decisions[r.ref];
              const risky = r.cover.startsWith("Would");
              return (
                <li key={r.ref} className="py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{r.who}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        {r.dates} · {r.days} working days · balance {r.balance} → {r.balance - r.days}
                      </p>
                      <p
                        className={`mt-1 flex items-center gap-1 text-sm ${
                          risky ? "font-semibold text-amber-700 dark:text-amber-300" : ""
                        }`}
                      >
                        {risky && <AlertTriangle size={16} aria-hidden />}
                        Cover: {r.cover}
                      </p>
                    </div>

                    {decision ? (
                      <p className="font-semibold text-teal">{decision} (saved)</p>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => decide(r.ref, "Approved")}
                          className="flex h-11 items-center gap-1 rounded-lg bg-teal px-4 font-semibold text-white"
                        >
                          <Check size={18} aria-hidden /> Approve
                        </button>
                        <button
                          onClick={() => setDeclining(r.ref)}
                          className="flex h-11 items-center gap-1 rounded-lg border border-rose-600 px-4 font-semibold text-rose-700 dark:text-rose-300"
                        >
                          <X size={18} aria-hidden /> Decline
                        </button>
                      </div>
                    )}
                  </div>

                  {declining === r.ref && !decision && (
                    <div className="mt-3 space-y-2">
                      <label htmlFor={`reason-${r.ref}`} className="block text-sm font-medium">
                        Reason for declining (required, the employee will see this)
                      </label>
                      <input
                        id={`reason-${r.ref}`}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
                      />
                      <button
                        disabled={reason.trim() === ""}
                        onClick={() => decide(r.ref, "Declined")}
                        className="h-11 rounded-lg bg-rose-700 px-4 font-semibold text-white disabled:opacity-40"
                      >
                        Confirm decline
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </main>
    </>
  );
}
