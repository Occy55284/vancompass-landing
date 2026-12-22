import Link from "next/link";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import DecisionList, { type DecisionItem } from "@/components/DecisionList";
import { Card } from "@/components/ui";
import { getBankHolidays, getMe, isManager } from "@/lib/data";
import { HOLIDAY_YEAR } from "@/lib/config";
import { isWorkingDay, parseKey, toKey } from "@/lib/days";
import { formatRange } from "@/lib/format";

type Emp = { id: string; full_name: string; team_id: string; role: string };
type Req = {
  id: string;
  reference: string;
  employee_id: string;
  start_date: string;
  end_date: string;
  working_days: number;
  status: string;
  comment: string | null;
};

// Screen 4: manager dashboard. Review cover, then approve or decline.
export default async function ManagerDashboard() {
  const { supabase, me } = await getMe();
  if (!isManager(me)) redirect("/employee");

  const bankHolidays = await getBankHolidays(supabase);
  const [teamsR, empsR, reqsR, balR] = await Promise.all([
    supabase.from("teams").select("id, name, max_off_at_once").order("name"),
    supabase.from("employees").select("id, full_name, team_id, role").eq("status", "active"),
    supabase
      .from("leave_requests")
      .select("id, reference, employee_id, start_date, end_date, working_days, status, comment")
      .in("status", ["pending", "approved", "cancellation_pending"])
      .gte("start_date", `${HOLIDAY_YEAR}-01-01`)
      .lte("end_date", `${HOLIDAY_YEAR}-12-31`)
      .order("start_date"),
    supabase.rpc("visible_balances", { yr: HOLIDAY_YEAR }),
  ]);

  const emps = (empsR.data ?? []) as Emp[];
  const reqs = (reqsR.data ?? []) as Req[];
  const empById = new Map(emps.map((e) => [e.id, e]));
  const balance = new Map(
    ((balR.data ?? []) as { employee_id: string; available: number }[]).map((b) => [
      b.employee_id,
      Number(b.available),
    ]),
  );
  const visibleTeamIds = new Set(emps.map((e) => e.team_id));
  const teams = (teamsR.data ?? []).filter((t) => visibleTeamIds.has(t.id));
  const teamById = new Map(teams.map((t) => [t.id, t]));

  // Cover: how many of the same team are already off on each working day of a request?
  function workingDaysOf(start: string, end: string) {
    const out: string[] = [];
    for (let d = parseKey(start); toKey(d) <= end; d.setDate(d.getDate() + 1)) {
      if (isWorkingDay(d, bankHolidays)) out.push(toKey(d));
    }
    return out;
  }
  function offOn(day: string, teamId: string, excludeId?: string) {
    return reqs.filter(
      (r) =>
        r.id !== excludeId &&
        empById.get(r.employee_id)?.team_id === teamId &&
        r.start_date <= day &&
        r.end_date >= day,
    ).length;
  }

  const today = toKey(new Date());
  const todayWorking = isWorkingDay(parseKey(today), bankHolidays);

  const items: DecisionItem[] = reqs
    .filter((r) => r.status === "pending" || r.status === "cancellation_pending")
    .map((r) => {
      const emp = empById.get(r.employee_id);
      const team = emp ? teamById.get(emp.team_id) : undefined;
      const limit = team?.max_off_at_once ?? 1;
      let peak = 0;
      let peakDay = "";
      for (const day of workingDaysOf(r.start_date, r.end_date)) {
        const n = emp ? offOn(day, emp.team_id, r.id) : 0;
        if (n > peak) {
          peak = n;
          peakDay = day;
        }
      }
      let cover = "No clashes";
      let coverLevel: DecisionItem["coverLevel"] = "ok";
      if (peak + 1 > limit) {
        cover = `Over the limit: ${peak} of ${limit} already off on ${formatRange(peakDay, peakDay)}`;
        coverLevel = "over";
      } else if (peak + 1 === limit) {
        cover = `Would reach the limit (${limit} of ${limit}) on ${formatRange(peakDay, peakDay)}`;
        coverLevel = "warn";
      } else if (peak > 0) {
        cover = `${peak} of ${limit} already off at the busiest point`;
      }

      const mustBeAdmin = me.role !== "admin" && (r.employee_id === me.id || emp?.role !== "employee");
      return {
        id: r.id,
        reference: r.reference,
        who: emp?.full_name ?? "Unknown",
        team: team?.name ?? "",
        dates: formatRange(r.start_date, r.end_date),
        days: r.working_days,
        balanceNow: balance.get(r.employee_id) ?? 0,
        isCancellation: r.status === "cancellation_pending",
        comment: r.comment,
        cover,
        coverLevel,
        blocked: mustBeAdmin ? "Managers' own requests are decided by the administrator." : null,
      };
    });

  return (
    <>
      <Header role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold">Manager dashboard</h1>

        <Card>
          <h2 className="mb-3 font-semibold">Away today (against each team&apos;s limit)</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teams.map((t) => {
              const n = todayWorking ? offOn(today, t.id) : 0;
              return (
                <li key={t.id} className="rounded-lg border border-slate-200 p-3 dark:border-white/10">
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-2xl font-bold">
                    {n} <span className="text-base font-normal">of {t.max_off_at_once}</span>
                  </p>
                  {n >= t.max_off_at_once && (
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">At limit</p>
                  )}
                </li>
              );
            })}
          </ul>
          <Link href="/planner" className="mt-3 inline-block text-sm font-medium text-teal underline">
            Open the planner
          </Link>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">Requests waiting for a decision ({items.length})</h2>
          <DecisionList items={items} />
        </Card>
      </main>
    </>
  );
}
