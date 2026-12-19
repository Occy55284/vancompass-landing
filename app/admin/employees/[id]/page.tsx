import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Header from "@/components/Header";
import EmployeeForm from "@/components/EmployeeForm";
import AdminActions from "@/components/AdminActions";
import SetupLink from "@/components/SetupLink";
import { Card, StatusBadge } from "@/components/ui";
import { getMe } from "@/lib/data";
import { HOLIDAY_YEAR } from "@/lib/config";
import { formatRange } from "@/lib/format";

type Json = Record<string, unknown> | null;
type Audit = { id: number; actor_id: string | null; action: string; details: Json; created_at: string };

const FIELD_LABELS: Record<string, string> = {
  employee_number: "Employee number",
  full_name: "Name",
  email: "Email",
  site_id: "Site",
  team_id: "Team",
  job_title: "Job title",
  start_date: "Start date",
  role: "Permission level",
};

export default async function EmployeeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, me } = await getMe();
  if (me.role !== "admin") redirect(me.role === "manager" ? "/manager" : "/employee");

  const [empR, sitesR, teamsR, entR, reqR, auditR, namesR] = await Promise.all([
    supabase.from("employees")
      .select("id, employee_number, full_name, email, site_id, team_id, job_title, start_date, role, status, auth_user_id")
      .eq("id", id).maybeSingle(),
    supabase.from("sites").select("id, name").order("name"),
    supabase.from("teams").select("id, name, site_id").order("name"),
    supabase.from("entitlements").select("annual_days, carried_over, adjustment_days")
      .eq("employee_id", id).eq("year", HOLIDAY_YEAR).maybeSingle(),
    supabase.from("leave_requests")
      .select("id, reference, start_date, end_date, working_days, status, decline_reason")
      .eq("employee_id", id).order("start_date", { ascending: false }),
    supabase.from("audit_log").select("id, actor_id, action, details, created_at")
      .eq("entity_id", id).order("created_at", { ascending: false }).limit(30),
    supabase.from("employees").select("id, full_name"),
  ]);

  const e = empR.data;
  if (!e) notFound();

  const sites = sitesR.data ?? [];
  const teams = teamsR.data ?? [];
  const siteName = new Map(sites.map((s) => [s.id, s.name]));
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const personName = new Map((namesR.data ?? []).map((p) => [p.id, p.full_name]));
  const requests = reqR.data ?? [];
  const pendingCount = requests.filter((r) => r.status === "pending" || r.status === "cancellation_pending").length;
  const adjustment = Number(entR.data?.adjustment_days ?? 0);

  // Turn a change-log row into a sentence.
  function describe(a: Audit): string {
    const d = a.details ?? {};
    if (a.action === "employee_created") return "Created the profile";
    if (a.action === "employee_status") return `Account status changed from ${d.from} to ${d.to}`;
    if (a.action === "setup_link_created") return d.has_login ? "Password reset link made" : "Sign-in link made";
    if (a.action === "setup_link_used") return d.had_login ? "Chose a new password using the link" : "Set up their login using the link";
    if (a.action === "entitlement_adjusted") {
      const days = Number(d.days);
      return `Allowance ${days > 0 ? "+" : ""}${days} days for ${d.year}. Reason: ${d.reason}`;
    }
    if (a.action === "employee_updated") {
      const before = (d.before ?? {}) as Record<string, unknown>;
      const after = (d.after ?? {}) as Record<string, unknown>;
      const show = (k: string, v: unknown) =>
        k === "site_id" ? siteName.get(String(v)) ?? "?" : k === "team_id" ? teamName.get(String(v)) ?? "?" : String(v ?? "none");
      const changes = Object.keys(FIELD_LABELS)
        .filter((k) => before[k] !== after[k])
        .map((k) => `${FIELD_LABELS[k]}: ${show(k, before[k])} → ${show(k, after[k])}`);
      const allowance = `Allowance ${d.year}: ${d.annual_days} + ${d.carried_over} carried over`;
      return changes.length ? `${changes.join("; ")}. ${allowance}` : `Saved with no profile changes. ${allowance}`;
    }
    return a.action;
  }

  return (
    <>
      <Header role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-6">
        <Link href="/admin/employees" className="text-sm text-teal underline">← All employees</Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold">{e.full_name}</h1>
          <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold capitalize text-slate-800 dark:bg-slate-700 dark:text-slate-100">
            {e.status}
          </span>
          <span className="text-sm text-slate-500 dark:text-slate-300">
            {e.auth_user_id ? "Has a login" : "No login yet"}
          </span>
        </div>

        <Card>
          <h2 className="mb-3 font-semibold">Details</h2>
          <EmployeeForm
            isSelf={e.id === me.id}
            sites={sites}
            teams={teams}
            initial={{
              id: e.id, employee_number: e.employee_number, full_name: e.full_name, email: e.email,
              site_id: e.site_id, team_id: e.team_id, job_title: e.job_title ?? "", start_date: e.start_date ?? "",
              role: e.role, annual_days: String(entR.data?.annual_days ?? 0),
              carried_over: String(entR.data?.carried_over ?? 0), hasLogin: Boolean(e.auth_user_id),
            }}
          />
          {adjustment !== 0 && (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-300">
              Plus {adjustment > 0 ? "+" : ""}{adjustment} days of adjustments for {HOLIDAY_YEAR} (see the change log).
            </p>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">Account and allowance actions</h2>
          <AdminActions id={e.id} name={e.full_name} status={e.status} isSelf={e.id === me.id} pendingCount={pendingCount} />
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">{e.auth_user_id ? "Password reset link" : "Sign-in link"}</h2>
          <SetupLink id={e.id} firstName={e.full_name.split(" ")[0]} hasLogin={Boolean(e.auth_user_id)} active={e.status === "active"} />
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">Booking history</h2>
          {requests.length === 0 && <p className="text-sm">No requests yet.</p>}
          <ul className="divide-y divide-slate-200 dark:divide-white/10">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="font-medium">{formatRange(r.start_date, r.end_date)}</span>{" "}
                  · {r.working_days} days · {r.reference}
                  {r.decline_reason && <span className="block text-xs">Reason: {r.decline_reason}</span>}
                </span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">Change log</h2>
          {(auditR.data ?? []).length === 0 && <p className="text-sm">No changes recorded yet.</p>}
          <ul className="divide-y divide-slate-200 dark:divide-white/10">
            {((auditR.data ?? []) as Audit[]).map((a) => (
              <li key={a.id} className="py-2 text-sm">
                <p>{describe(a)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  {personName.get(a.actor_id ?? "") ?? "Unknown"} ·{" "}
                  {new Date(a.created_at).toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "medium", timeStyle: "short" })}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </main>
    </>
  );
}
