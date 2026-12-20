import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import Header from "@/components/Header";
import { Card } from "@/components/ui";
import PrintButton from "@/components/PrintButton";
import { getMe, isManager } from "@/lib/data";
import { HOLIDAY_YEAR } from "@/lib/config";
import { isWeekend, toKey } from "@/lib/days";

type Emp = { id: string; full_name: string; team_id: string };
type Req = { employee_id: string; start_date: string; end_date: string; status: string };

// Screen 5: the planner. Replaces the Excel sheet: names across the top, dates down the left.
export default async function Planner({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; team?: string }>;
}) {
  const { m, team } = await searchParams;
  const { supabase, me } = await getMe();
  if (!isManager(me)) redirect("/employee");

  // Which month? (default: this month if we're in the holiday year, otherwise January)
  const now = new Date();
  const fallback = now.getFullYear() === HOLIDAY_YEAR ? now.getMonth() : 0;
  const parsed = m && /^\d{4}-\d{2}$/.test(m) ? Number(m.slice(5)) - 1 : fallback;
  const month = parsed >= 0 && parsed <= 11 ? parsed : fallback;
  const first = new Date(HOLIDAY_YEAR, month, 1);
  const last = new Date(HOLIDAY_YEAR, month + 1, 0);
  const days = Array.from({ length: last.getDate() }, (_, i) => new Date(HOLIDAY_YEAR, month, i + 1));
  const monthKey = (mo: number) => `${HOLIDAY_YEAR}-${String(mo + 1).padStart(2, "0")}`;

  const [teamsR, empsR, reqsR, bhR, balR] = await Promise.all([
    supabase.from("teams").select("id, name, max_off_at_once").order("name"),
    supabase.from("employees").select("id, full_name, team_id").eq("status", "active").order("full_name"),
    supabase
      .from("leave_requests")
      .select("employee_id, start_date, end_date, status")
      .in("status", ["pending", "approved", "cancellation_pending"])
      .lte("start_date", toKey(last))
      .gte("end_date", toKey(first)),
    supabase.from("bank_holidays").select("day, name"),
    supabase.rpc("visible_balances", { yr: HOLIDAY_YEAR }),
  ]);

  const emps = (empsR.data ?? []) as Emp[];
  const reqs = (reqsR.data ?? []) as Req[];
  const bankHolidays = new Set((bhR.data ?? []).map((b) => b.day as string));
  const balance = new Map(
    ((balR.data ?? []) as { employee_id: string; available: number }[]).map((b) => [
      b.employee_id,
      Number(b.available),
    ]),
  );
  const visibleTeamIds = new Set(emps.map((e) => e.team_id));
  const teams = (teamsR.data ?? []).filter((t) => visibleTeamIds.has(t.id));

  const selected =
    team === "all" ? "all" : teams.find((t) => t.id === team)?.id ?? teams.find((t) => t.id === me.team_id)?.id ?? "all";
  const selectedTeam = teams.find((t) => t.id === selected);
  const people = selected === "all" ? emps : emps.filter((e) => e.team_id === selected);

  const href = (mo: number, tm: string) => `/planner?m=${monthKey(mo)}&team=${tm}`;
  const cover = (personId: string, day: string) =>
    reqs.find((r) => r.employee_id === personId && r.start_date <= day && r.end_date >= day);

  return (
    <>
      <Header role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 py-6 print:max-w-none print:space-y-2 print:p-0">
        <h1 className="text-xl font-bold print:text-base">
          Planner
          <span className="hidden print:inline">
            {" "}– {selectedTeam?.name ?? "All staff"}, {first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
          </span>
        </h1>

        <nav aria-label="Team" className="flex flex-wrap gap-2 print:hidden">
          {[{ id: "all", name: "All staff" }, ...teams].map((t) => (
            <Link
              key={t.id}
              href={href(month, t.id)}
              aria-current={selected === t.id ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm ${
                selected === t.id
                  ? "border-teal bg-teal font-semibold text-white"
                  : "border-slate-300 hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10"
              }`}
            >
              {t.name}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 print:hidden">
          {month > 0 ? (
            <Link href={href(month - 1, selected)} aria-label="Previous month" className="rounded-full p-2 hover:bg-slate-200 dark:hover:bg-white/10">
              <ChevronLeft />
            </Link>
          ) : (
            <span className="w-10" />
          )}
          <h2 className="min-w-40 text-center text-lg font-semibold">
            {first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
          </h2>
          {month < 11 ? (
            <Link href={href(month + 1, selected)} aria-label="Next month" className="rounded-full p-2 hover:bg-slate-200 dark:hover:bg-white/10">
              <ChevronRight />
            </Link>
          ) : (
            <span className="w-10" />
          )}
        </div>

        <div className="flex flex-wrap gap-2 print:hidden" aria-label="Downloads">
          <a
            href={`/export/planner?team=${selected}`}
            download
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10"
          >
            <Download size={16} aria-hidden /> Planner (Excel)
          </a>
          <a
            href={`/export/balances?team=${selected}`}
            download
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10"
          >
            <Download size={16} aria-hidden /> Balances (Excel)
          </a>
          <PrintButton />
        </div>

        <ul className="flex flex-wrap gap-4 text-sm" aria-label="Key">
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-teal" /> Approved (A)</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-amber-400" /> Pending (P)</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-violet-400" /> Cancellation pending (C)</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-slate-300 dark:bg-slate-600" /> Weekend</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-sky-300 dark:bg-sky-700" /> Bank holiday (BH)</li>
        </ul>

        <Card className="overflow-x-auto p-0 print:overflow-visible print:shadow-none">
          <table className="w-full border-collapse text-sm print:text-[7px] print:leading-tight">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-white p-2 text-left print:p-0.5 dark:bg-[#12273a]">Date</th>
                {people.map((p) => (
                  <th key={p.id} className="min-w-20 p-2 text-left align-bottom text-xs print:min-w-0 print:break-words print:p-0.5 print:text-[7px]">
                    {p.full_name}
                    <span className="block font-normal text-slate-500 dark:text-slate-300">
                      {balance.get(p.id) ?? "–"} left
                    </span>
                  </th>
                ))}
                <th className="p-2 text-left print:p-0.5">Away</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const key = toKey(d);
                const weekend = isWeekend(d);
                const bh = bankHolidays.has(key);
                const off = people.filter((p) => cover(p.id, key)).length;
                const limit = selectedTeam?.max_off_at_once;
                const atLimit = !weekend && !bh && limit !== undefined && off >= limit;
                return (
                  <tr key={key} className="border-t border-slate-200 dark:border-white/10">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 whitespace-nowrap bg-white p-2 text-left font-medium print:p-0.5 dark:bg-[#12273a]"
                    >
                      {d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })}
                    </th>
                    {people.map((p) => {
                      const r = cover(p.id, key);
                      let cls = "";
                      let label = "";
                      if (bh) { cls = "bg-sky-300 dark:bg-sky-700"; label = "BH"; }
                      else if (weekend) { cls = "bg-slate-300 dark:bg-slate-600"; }
                      else if (r?.status === "approved") { cls = "bg-teal text-white"; label = "A"; }
                      else if (r?.status === "pending") { cls = "bg-amber-400 text-navy"; label = "P"; }
                      else if (r?.status === "cancellation_pending") { cls = "bg-violet-400 text-navy"; label = "C"; }
                      return (
                        <td key={p.id} className={`p-2 text-center font-semibold print:p-0 ${cls}`}>
                          {label}
                        </td>
                      );
                    })}
                    <td className={`whitespace-nowrap p-2 font-semibold print:p-0.5 ${atLimit ? "text-amber-700 dark:text-amber-300" : ""}`}>
                      {weekend || bh ? "" : limit !== undefined ? `${off} of ${limit}${atLimit ? " ⚠" : ""}` : off}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </main>
    </>
  );
}
