"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { inputCls } from "@/components/ui";
import { HOLIDAY_YEAR } from "@/lib/config";

type Status = "active" | "suspended" | "archived";

// Suspend / archive / restore, and add or remove days with a recorded reason.
export default function AdminActions({
  id,
  name,
  status,
  isSelf,
  pendingCount,
}: {
  id: string;
  name: string;
  status: Status;
  isSelf: boolean;
  pendingCount: number;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState("");
  const [reason, setReason] = useState("");
  const [adjusted, setAdjusted] = useState(false);

  async function setStatus(next: Status, question: string) {
    if (!window.confirm(question)) return;
    setBusy(true);
    setError("");
    const { error } = await createClient().rpc("admin_set_status", { p_id: id, p_status: next });
    setBusy(false);
    if (error) setError(error.message);
    else router.refresh();
  }

  async function adjust(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setAdjusted(false);
    const { error } = await createClient().rpc("admin_adjust_entitlement", {
      p_id: id,
      p_year: HOLIDAY_YEAR,
      p_days: Number(days),
      p_reason: reason,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setDays("");
    setReason("");
    setAdjusted(true);
    router.refresh();
  }

  const btn = "h-11 rounded-lg border px-4 text-sm font-semibold disabled:opacity-50";
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 font-medium">Account status</h3>
        {isSelf ? (
          <p className="text-sm">You can&apos;t change your own account status.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {status === "active" ? (
              <>
                <button disabled={busy} className={`${btn} border-amber-600 text-amber-800 dark:text-amber-200`}
                  onClick={() => setStatus("suspended", `Suspend ${name}? They are signed out of everything straight away and can't sign in until restored.`)}>
                  Suspend
                </button>
                <button disabled={busy} className={`${btn} border-rose-600 text-rose-700 dark:text-rose-300`}
                  onClick={() => setStatus("archived", `Archive ${name}? Use this when someone has left. Their history is kept and they lose access immediately.`)}>
                  Archive (left the company)
                </button>
              </>
            ) : (
              <button disabled={busy} className={`${btn} border-teal text-teal`}
                onClick={() => setStatus("active", `Restore ${name}? They will be able to sign in again.`)}>
                Restore account
              </button>
            )}
          </div>
        )}
        {status !== "active" && pendingCount > 0 && (
          <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
            {pendingCount} request{pendingCount === 1 ? " is" : "s are"} still waiting for a decision.
          </p>
        )}
      </div>

      <form onSubmit={adjust} className="space-y-3">
        <h3 className="font-medium">Adjust {HOLIDAY_YEAR} allowance</h3>
        <p className="text-sm text-slate-500 dark:text-slate-300">
          Add days (e.g. 2) or remove days (e.g. -1). A reason is required and is saved in the change log.
        </p>
        <div className="grid gap-3 sm:grid-cols-[8rem_1fr_auto]">
          <div>
            <label htmlFor="adj-days" className="mb-1 block text-sm font-medium">Days</label>
            <input id="adj-days" type="number" step="0.5" required value={days}
              onChange={(e) => setDays(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="adj-reason" className="mb-1 block text-sm font-medium">Reason</label>
            <input id="adj-reason" required value={reason}
              onChange={(e) => setReason(e.target.value)} className={inputCls} />
          </div>
          <button type="submit" disabled={busy}
            className="h-12 self-end rounded-lg bg-teal px-6 font-semibold text-white disabled:opacity-50">
            Apply
          </button>
        </div>
        {adjusted && <p role="status" className="text-sm text-emerald-800 dark:text-emerald-200">Adjustment saved.</p>}
      </form>

      {error && (
        <p role="alert" className="rounded-lg bg-rose-100 p-3 text-sm text-rose-900 dark:bg-rose-900/40 dark:text-rose-100">
          {error}
        </p>
      )}
    </div>
  );
}
