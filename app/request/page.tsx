"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import Header from "@/components/Header";
import { Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { HOLIDAY_YEAR } from "@/lib/config";
import { formatDate, previewRequest, toKey, type BankHolidays } from "@/lib/days";

type Who = { id: string; name: string; role: "employee" | "manager" | "admin" };

// First Monday that is at least three weeks away: a sensible default that meets the notice rule.
function defaultDates() {
  const d = new Date();
  d.setDate(d.getDate() + 21);
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
  const end = new Date(d);
  end.setDate(end.getDate() + 4);
  return { start: toKey(d), end: toKey(end) };
}

// Screen 3: requesting holiday. Pick dates, see the cost, send. The database re-checks every rule.
export default function RequestPage() {
  const supabase = createClient();
  const [who, setWho] = useState<Who | null>(null);
  const [available, setAvailable] = useState<number | null>(null);
  const [bankHolidays, setBankHolidays] = useState<BankHolidays>({});
  const [start, setStart] = useState(defaultDates().start);
  const [end, setEnd] = useState(defaultDates().end);
  const [comment, setComment] = useState("");
  const [warn, setWarn] = useState(false);
  const [error, setError] = useState("");
  const [sentRef, setSentRef] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("employees")
        .select("id, full_name, role")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      if (data) setWho({ id: data.id, name: data.full_name, role: data.role });
      const bh = await supabase.from("bank_holidays").select("day, name");
      setBankHolidays(Object.fromEntries((bh.data ?? []).map((b) => [b.day as string, b.name as string])));
      const bal = await supabase.rpc("my_available_days", { yr: HOLIDAY_YEAR });
      setAvailable(Number(bal.data ?? 0));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const preview = start && end ? previewRequest(start, end, bankHolidays) : null;

  // Ask the database whether the team is close to its limit (it never names colleagues).
  useEffect(() => {
    if (!preview) return;
    let cancelled = false;
    supabase.rpc("team_pressure", { p_start: start, p_end: end }).then(({ data }) => {
      if (!cancelled) setWarn(Boolean(data));
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, end]);

  async function send() {
    if (!who) return;
    setBusy(true);
    setError("");
    const { data, error } = await supabase
      .from("leave_requests")
      .insert({ employee_id: who.id, start_date: start, end_date: end, comment: comment || null })
      .select("reference")
      .single();
    setBusy(false);
    if (error) {
      // The database's messages are written in plain English (notice, length, balance, overlap)
      setError(
        error.message.includes("no_overlapping_requests")
          ? "You already have a request or booking on some of these dates."
          : error.message,
      );
      return;
    }
    setSentRef(data.reference);
  }

  const header = who ? <Header role={who.role} name={who.name} /> : null;

  if (sentRef) {
    return (
      <>
        {header}
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
          <Card className="text-center">
            <CheckCircle2 className="mx-auto text-teal" size={48} aria-hidden />
            <h1 className="mt-3 text-xl font-bold">Request sent</h1>
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Reference {sentRef}. Your manager has been asked to decide. Your days are only
              deducted if it is approved.
            </p>
            <Link
              href="/employee"
              className="mt-5 inline-block h-12 rounded-lg bg-teal px-8 font-semibold leading-[3rem] text-white"
            >
              Back to home
            </Link>
          </Card>
        </main>
      </>
    );
  }

  const projected = preview && available !== null ? available - preview.workingDays : available;

  return (
    <>
      {header}
      <main className="mx-auto w-full max-w-xl flex-1 space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold">Request holiday</h1>

        <Card className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="start" className="mb-1 block text-sm font-medium">
                First day off
              </label>
              <input
                id="start"
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="end" className="mb-1 block text-sm font-medium">
                Last day off
              </label>
              <input
                id="end"
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
              />
            </div>
          </div>

          {preview ? (
            <div className="space-y-3 rounded-lg bg-teal-soft p-4 text-navy dark:bg-teal/20 dark:text-white">
              <p className="text-3xl font-bold">
                {preview.workingDays} working day{preview.workingDays === 1 ? "" : "s"}
              </p>
              <p className="text-sm">
                Back at work on <strong>{formatDate(preview.returnDate)}</strong>
              </p>
              {available !== null && (
                <p className="text-sm">
                  Balance after approval: <strong>{projected} days</strong> (now {available})
                </p>
              )}
              {preview.excluded.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer">{preview.excluded.length} days not counted</summary>
                  <ul className="mt-1 list-disc pl-5">
                    {preview.excluded.map((e) => (
                      <li key={e.date}>
                        {formatDate(new Date(e.date + "T00:00:00"))}: {e.reason}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          ) : (
            <p role="alert" className="text-rose-700 dark:text-rose-300">
              The last day can&apos;t be before the first day.
            </p>
          )}

          {warn && preview && (
            <p className="flex gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
              <AlertTriangle size={20} className="shrink-0" aria-hidden />
              Your department is close to its limit on some of these days. You can still send the
              request, but it may be declined.
            </p>
          )}

          <div>
            <label htmlFor="comment" className="mb-1 block text-sm font-medium">
              Comment (optional)
            </label>
            <textarea
              id="comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-rose-100 p-3 text-sm text-rose-900 dark:bg-rose-900/40 dark:text-rose-100">
              {error}
            </p>
          )}

          <button
            disabled={!who || !preview || preview.workingDays === 0 || busy}
            onClick={send}
            className="h-12 w-full rounded-lg bg-teal font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            {busy ? "Sending…" : "Send request"}
          </button>
        </Card>
      </main>
    </>
  );
}
