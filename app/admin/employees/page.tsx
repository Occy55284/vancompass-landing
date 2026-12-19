import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import Header from "@/components/Header";
import { Card, inputCls } from "@/components/ui";
import { getMe } from "@/lib/data";
import { HOLIDAY_YEAR } from "@/lib/config";

type Emp = {
  id: string;
  employee_number: string;
  full_name: string;
  email: string;
  site_id: string;
  team_id: string;
  job_title: string | null;
  role: string;
  status: string;
  auth_user_id: string | null;
};

const statusStyle: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100",
  suspended: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100",
  archived: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100",
};
const roleText: Record<string, string> = { employee: "Employee", manager: "Manager", admin: "Administrator" };

// Administrator only: find, add and manage employee profiles.
export default async function EmployeeList({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; site?: string; team?: string; status?: string }>;
}) {
  const { q = "", site = "", team = "", status = "active" } = await searchParams;
  const { supabase, me } = await getMe();
  if (me.role !== "admin") redirect(me.role === "manager" ? "/manager" : "/employee");

  const [empsR, sitesR, teamsR, balR] = await Promise.all([
    supabase
      .from("employees")
      .select("id, employee_number, full_name, email, site_id, team_id, job_title, role, status, auth_user_id")
      .order("full_name"),
    supabase.from("sites").select("id, name").order("name"),
    supabase.from("teams").select("id, name, site_id").order("name"),
    supabase.rpc("visible_balances", { yr: HOLIDAY_YEAR }),
  ]);
  const sites = sitesR.data ?? [];
  const teams = teamsR.data ?? [];
  const siteName = new Map(sites.map((s) => [s.id, s.name]));
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const balance = new Map(
    ((balR.data ?? []) as { employee_id: string; available: number }[]).map((b) => [b.employee_id, Number(b.available)]),
  );

  const needle = q.trim().toLowerCase();
  const rows = ((empsR.data ?? []) as Emp[]).filter(
    (e) =>
      (!needle || e.full_name.toLowerCase().includes(needle) || e.employee_number.toLowerCase().includes(needle) || e.email.toLowerCase().includes(needle)) &&
      (!site || e.site_id === site) &&
      (!team || e.team_id === team) &&
      (status === "all" || e.status === status),
  );

  return (
    <>
      <Header role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold">Employees</h1>
          <Link href="/admin/employees/new"
            className="flex h-11 items-center gap-1 rounded-lg bg-teal px-4 font-semibold text-white hover:opacity-90">
            <Plus size={18} aria-hidden /> Add employee
          </Link>
        </div>

        <Card>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" role="search">
            <div className="lg:col-span-2">
              <label htmlFor="q" className="mb-1 block text-sm font-medium">Search</label>
              <input id="q" name="q" defaultValue={q} placeholder="Name, number or email" className={inputCls} />
            </div>
            <div>
              <label htmlFor="site" className="mb-1 block text-sm font-medium">Site</label>
              <select id="site" name="site" defaultValue={site} className={inputCls}>
                <option value="">All sites</option>
                {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="team" className="mb-1 block text-sm font-medium">Team</label>
              <select id="team" name="team" defaultValue={team} className={inputCls}>
                <option value="">All teams</option>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="status" className="mb-1 block text-sm font-medium">Account</label>
              <select id="status" name="status" defaultValue={status} className={inputCls}>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="archived">Archived</option>
                <option value="all">All</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-5">
              <button type="submit" className="h-11 rounded-lg border border-teal px-6 font-semibold text-teal hover:bg-teal-soft dark:hover:bg-white/10">
                Search
              </button>
            </div>
          </form>
        </Card>

        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[40rem] border-collapse text-sm">
            <caption className="p-4 text-left text-sm text-slate-500 dark:text-slate-300">
              {rows.length} {rows.length === 1 ? "person" : "people"}
            </caption>
            <thead>
              <tr className="border-t border-slate-200 text-left dark:border-white/10">
                <th className="p-3">No.</th>
                <th className="p-3">Name</th>
                <th className="p-3">Team</th>
                <th className="p-3">Permission</th>
                <th className="p-3">Days left</th>
                <th className="p-3">Account</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="border-t border-slate-200 dark:border-white/10">
                  <td className="p-3 font-mono">{e.employee_number}</td>
                  <td className="p-3">
                    <Link href={`/admin/employees/${e.id}`} className="font-medium text-teal underline">
                      {e.full_name}
                    </Link>
                    {e.job_title && <span className="block text-xs text-slate-500 dark:text-slate-300">{e.job_title}</span>}
                  </td>
                  <td className="p-3">
                    {teamName.get(e.team_id)}
                    <span className="block text-xs text-slate-500 dark:text-slate-300">{siteName.get(e.site_id)}</span>
                  </td>
                  <td className="p-3">{roleText[e.role]}</td>
                  <td className="p-3">{balance.get(e.id) ?? "–"}</td>
                  <td className="p-3">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[e.status]}`}>
                      {e.status[0].toUpperCase() + e.status.slice(1)}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-300">
                      {e.auth_user_id ? "Has login" : "No login yet"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-4 text-sm">No one matches these filters.</p>}
        </Card>
      </main>
    </>
  );
}
