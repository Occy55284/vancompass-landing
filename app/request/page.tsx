"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import Header from "@/components/Header";
import { Card } from "@/components/ui";
import { formatDate, previewRequest } from "@/lib/days";
import { available } from "@/lib/mock";

// Screen 3: requesting holiday. Pick dates, see the cost before sending.
export default function RequestPage() {
  const [start, setStart] = useState("2027-07-12");
  const [end, setEnd] = useState("2027-07-16");
  const [sent, setSent] = useState(false);

  const preview = start && end ? previewRequest(start, end) : null;
  const projected = preview ? available - preview.workingDays : available;

  // Pretend department check (the real one will use real bookings)
  const clash = start <= "2027-07-14" && end >= "2027-07-14";

  if (sent) {
    return (
      <>
        <Header role="employee" />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
          <Card className="text-center">
            <CheckCircle2 className="mx-auto text-teal" size={48} aria-hidden />
            <h1 className="mt-3 text-xl font-bold">Request sent</h1>
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Reference HP-2027-0035. Your manager (Peter) has been notified. Your
              days are only deducted if it is approved.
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

  return (
    <>
      <Header role="employee" />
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
              <p className="text-sm">
                Balance after approval: <strong>{projected} days</strong> (now {available})
              </p>
              {preview.excluded.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer">
                    {preview.excluded.length} days not counted
                  </summary>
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

          {clash && preview && (
            <p className="flex gap-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
              <AlertTriangle size={20} className="shrink-0" aria-hidden />
              Your department is close to its limit on some of these days. You can
              still send the request, but it may be declined.
            </p>
          )}

          <div>
            <label htmlFor="comment" className="mb-1 block text-sm font-medium">
              Comment (optional)
            </label>
            <textarea
              id="comment"
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
            />
          </div>

          <button
            disabled={!preview || preview.workingDays === 0}
            onClick={() => setSent(true)}
            className="h-12 w-full rounded-lg bg-teal font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            Send request
          </button>
        </Card>
      </main>
    </>
  );
}
