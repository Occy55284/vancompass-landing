import Link from "next/link";
import Header from "@/components/Header";
import { Card, StatusBadge } from "@/components/ui";
import { available, me, myRequests } from "@/lib/mock";

// Screen 2: what an employee sees. Only their own holidays.
export default function EmployeeDashboard() {
  const rows = [
    ["Annual leave", me.allowance],
    ["Carried over", me.carriedOver],
    ["Taken", me.taken],
    ["Upcoming (approved)", me.upcoming],
    ["Pending", me.pending],
  ] as const;

  return (
    <>
      <Header role="employee" />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold">Hello, {me.name.split(" ")[0]}</h1>

        <Card className="text-center">
          <p className="text-sm uppercase tracking-wide text-slate-500 dark:text-slate-300">
            Days available
          </p>
          <p className="text-7xl font-bold text-teal">{available}</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
            {me.allowance} annual + {me.carriedOver} carried over − {me.taken} taken −{" "}
            {me.upcoming} booked
          </p>
          <Link
            href="/request"
            className="mt-4 inline-block h-12 rounded-lg bg-teal px-8 font-semibold leading-[3rem] text-white hover:opacity-90"
          >
            Request holiday
          </Link>
        </Card>

        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <h2 className="mb-3 font-semibold">Your 2027 breakdown</h2>
            <dl className="divide-y divide-slate-200 dark:divide-white/10">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between py-2">
                  <dt>{label}</dt>
                  <dd className="font-semibold">{value} days</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 rounded-lg bg-teal-soft p-3 text-sm text-navy dark:bg-teal/20 dark:text-white">
              Next holiday: <strong>3–14 May 2027</strong>, back on Monday 17 May.
            </p>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Your requests</h2>
            <ul className="divide-y divide-slate-200 dark:divide-white/10">
              {myRequests.map((r) => (
                <li key={r.ref} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{r.dates}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-300">
                    {r.days} working days · {r.ref}
                  </p>
                  {r.note && <p className="mt-1 text-sm">Reason: {r.note}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </main>
    </>
  );
}
