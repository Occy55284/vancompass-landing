"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type DecisionItem = {
  id: string;
  reference: string;
  who: string;
  team: string;
  dates: string;
  days: number;
  balanceNow: number;
  isCancellation: boolean;
  comment: string | null;
  cover: string;
  coverLevel: "ok" | "warn" | "over";
  blocked: string | null; // why this manager can't decide it (e.g. "must be decided by the administrator")
};

// The list of requests waiting for a decision. The database re-checks everything when you press a button.
export default function DecisionList({ items }: { items: DecisionItem[] }) {
  const router = useRouter();
  const [declining, setDeclining] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function decide(id: string, outcome: "approve" | "decline") {
    setBusy(id);
    setErrors((e) => ({ ...e, [id]: "" }));
    const { error } = await createClient().rpc("decide_request", {
      p_request: id,
      p_outcome: outcome,
      p_reason: outcome === "decline" ? reason : null,
    });
    setBusy(null);
    if (error) {
      setErrors((e) => ({ ...e, [id]: error.message }));
      return;
    }
    setDeclining(null);
    setReason("");
    router.refresh();
  }

  if (items.length === 0) return <p className="text-sm">Nothing is waiting for you.</p>;

  return (
    <ul className="divide-y divide-slate-200 dark:divide-white/10">
      {items.map((r) => (
        <li key={r.id} className="py-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold">
                {r.who}{" "}
                {r.isCancellation && (
                  <span className="ml-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-900 dark:bg-violet-900/40 dark:text-violet-100">
                    Cancellation request
                  </span>
                )}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                {r.team} · {r.dates} · {r.days} working days
                {r.isCancellation ? "" : ` · balance ${r.balanceNow} → ${r.balanceNow - r.days}`}
              </p>
              <p
                className={`mt-1 flex items-center gap-1 text-sm ${
                  r.coverLevel !== "ok" ? "font-semibold text-amber-700 dark:text-amber-300" : ""
                }`}
              >
                {r.coverLevel !== "ok" && <AlertTriangle size={16} aria-hidden />}
                Cover: {r.cover}
              </p>
              {r.comment && <p className="mt-1 text-sm">Comment: {r.comment}</p>}
              <p className="text-xs text-slate-500 dark:text-slate-300">{r.reference}</p>
            </div>

            {r.blocked ? (
              <p className="max-w-[14rem] text-sm italic">{r.blocked}</p>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => decide(r.id, "approve")}
                  disabled={busy === r.id}
                  className="flex h-11 items-center gap-1 rounded-lg bg-teal px-4 font-semibold text-white disabled:opacity-50"
                >
                  <Check size={18} aria-hidden /> {r.isCancellation ? "Allow cancel" : "Approve"}
                </button>
                <button
                  onClick={() => setDeclining(r.id)}
                  disabled={busy === r.id}
                  className="flex h-11 items-center gap-1 rounded-lg border border-rose-600 px-4 font-semibold text-rose-700 disabled:opacity-50 dark:text-rose-300"
                >
                  <X size={18} aria-hidden /> {r.isCancellation ? "Keep booking" : "Decline"}
                </button>
              </div>
            )}
          </div>

          {declining === r.id && !r.blocked && (
            <div className="mt-3 space-y-2">
              <label htmlFor={`reason-${r.id}`} className="block text-sm font-medium">
                Reason (required, the employee will see this)
              </label>
              <input
                id={`reason-${r.id}`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
              />
              <button
                disabled={reason.trim() === "" || busy === r.id}
                onClick={() => decide(r.id, "decline")}
                className="h-11 rounded-lg bg-rose-700 px-4 font-semibold text-white disabled:opacity-40"
              >
                Confirm
              </button>
            </div>
          )}

          {errors[r.id] && (
            <p role="alert" className="mt-2 rounded-lg bg-rose-100 p-3 text-sm text-rose-900 dark:bg-rose-900/40 dark:text-rose-100">
              {errors[r.id]}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
