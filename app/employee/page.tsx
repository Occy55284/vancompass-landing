import Link from "next/link";
import Header from "@/components/Header";
import CancelButton from "@/components/CancelButton";
import { Card, StatusBadge } from "@/components/ui";
import { getBankHolidays, getMe } from "@/lib/data";
import { HOLIDAY_YEAR } from "@/lib/config";
import { toKey, formatDate, previewRequest } from "@/lib/days";
import { formatRange } from "@/lib/format";

type Req = {
  id: string;
  reference: string;
  start_date: string;
  end_date: string;
  working_days: number;
  status: string;
  decline_reason: string | null;
};

// Screen 2: what an employee sees. Only their own holidays.
export default async function EmployeeDashboard() {
  const { supabase, me } = await getMe();

  const bankHolidays = await getBankHolidays(supabase);
  const [ent, reqs, bal] = await Promise.all([
    supabase
      .from("entitlements")
      .select("annual_days, carried_over, adjustment_days")
      .eq("employee_id", me.id)
      .eq("year", HOLIDAY_YEAR)
      .maybeSingle(),
    supabase
      .from("leave_requests")
      .select("id, reference, start_date, end_date, working_days, status, decline_reason")
      .eq("employee_id", me.id)
      .order("start_date", { ascending: false }),
    supabase.rpc("my_available_days", { yr: HOLIDAY_YEAR }),
  ]);

  const requests = (reqs.data ?? []) as Req[];
  const today = toKey(new Date());
  const inYear = requests.filter((r) => r.start_date.startsWith(String(HOLIDAY_YEAR)));
  const booked = inYear.filter((r) => r.status === "approved" || r.status === "cancellation_pending");
  const sum = (list: Req[]) => list.reduce((n, r) => n + r.working_days, 0);
  const taken = sum(booked.filter((r) => r.end_date < today));
  const upcoming = sum(booked.filter((r) => r.end_date >= today));
  const pending = sum(inYear.filter((r) => r.status === "pending"));
  const available = Number(bal.data ?? 0);

  const annual = Number(ent.data?.annual_days ?? 0);
  const carried = Number(ent.data?.carried_over ?? 0);
  const adjust = Number(ent.data?.adjustment_days ?? 0);

  const next = booked
    .filter((r) => r.end_date >= today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
  const nextBack = next ? previewRequest(next.start_date, next.end_date, bankHolidays)?.returnDate : null;

  const rows: [string, number][] = [
    ["Annual leave", annual],
    ["Carried over", carried],
    ...(adjust !== 0 ? ([["Adjustments", adjust]] as [string, number][]) : []),
    ["Taken", taken],
    ["Upcoming (approved)", upcoming],
    ["Pending", pending],
  ];

  return (
    <>
      <Header role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold">Hello, {me.full_name.split(" ")[0]}</h1>

        <Card className="text-center">
          <p className="text-sm uppercase tracking-wide text-slate-500 dark:text-slate-300">
            Days available in {HOLIDAY_YEAR}
          </p>
          <p className="text-7xl font-bold text-teal">{available}</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
            {annual} annual + {carried} carried over{adjust ? ` + ${adjust} adjustment` : ""} −{" "}
            {taken + upcoming} booked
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
            <h2 className="mb-3 font-semibold">Your {HOLIDAY_YEAR} breakdown</h2>
            <dl className="divide-y divide-slate-200 dark:divide-white/10">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between py-2">
                  <dt>{label}</dt>
                  <dd className="font-semibold">{value} days</dd>
                </div>
              ))}
            </dl>
            {next && nextBack && (
              <p className="mt-3 rounded-lg bg-teal-soft p-3 text-sm text-navy dark:bg-teal/20 dark:text-white">
                Next holiday: <strong>{formatRange(next.start_date, next.end_date)}</strong>, back on{" "}
                {formatDate(nextBack)}.
              </p>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Your requests</h2>
            {requests.length === 0 && <p className="text-sm">No requests yet.</p>}
            <ul className="divide-y divide-slate-200 dark:divide-white/10">
              {requests.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{formatRange(r.start_date, r.end_date)}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-300">
                    {r.working_days} working days · {r.reference}
                  </p>
                  {r.status === "declined" && r.decline_reason && (
                    <p className="mt-1 text-sm">Reason: {r.decline_reason}</p>
                  )}
                  {(r.status === "pending" || (r.status === "approved" && r.end_date >= today)) && (
                    <CancelButton id={r.id} approved={r.status === "approved"} />
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </main>
    </>
  );
}
