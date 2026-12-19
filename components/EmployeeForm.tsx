"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { inputCls } from "@/components/ui";
import { HOLIDAY_YEAR } from "@/lib/config";

export type Option = { id: string; name: string; site_id?: string };
export type EmployeeValues = {
  id: string | null;
  employee_number: string;
  full_name: string;
  email: string;
  site_id: string;
  team_id: string;
  job_title: string;
  start_date: string;
  role: "employee" | "manager" | "admin";
  annual_days: string;
  carried_over: string;
  hasLogin: boolean;
};

// Add a new employee, or edit an existing one (including moving them to another team).
export default function EmployeeForm({
  initial,
  sites,
  teams,
  isSelf,
}: {
  initial: EmployeeValues;
  sites: Option[];
  teams: Option[];
  isSelf: boolean;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof EmployeeValues>(key: K, value: EmployeeValues[K]) => {
    setSaved(false);
    setV((old) => ({ ...old, [key]: value }));
  };
  const teamsForSite = teams.filter((t) => t.site_id === v.site_id);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    const { data, error } = await createClient().rpc("admin_save_employee", {
      p_id: v.id,
      p_employee_number: v.employee_number,
      p_full_name: v.full_name,
      p_email: v.email,
      p_site_id: v.site_id,
      p_team_id: v.team_id,
      p_job_title: v.job_title,
      p_start_date: v.start_date || null,
      p_role: v.role,
      p_year: HOLIDAY_YEAR,
      p_annual: Number(v.annual_days),
      p_carried: Number(v.carried_over),
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (!v.id) {
      router.push(`/admin/employees/${data}`);
    } else {
      setSaved(true);
    }
    router.refresh();
  }

  const label = "mb-1 block text-sm font-medium";
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="num" className={label}>Employee number</label>
          <input id="num" required value={v.employee_number} inputMode="numeric"
            onChange={(e) => set("employee_number", e.target.value)} className={inputCls} />
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">Keep leading zeros, e.g. 0042.</p>
        </div>
        <div>
          <label htmlFor="name" className={label}>Full name</label>
          <input id="name" required value={v.full_name}
            onChange={(e) => set("full_name", e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" type="email" required value={v.email}
            disabled={v.hasLogin}
            onChange={(e) => set("email", e.target.value)} className={`${inputCls} disabled:opacity-60`} />
          {v.hasLogin && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
              Locked because this person already has a login.
            </p>
          )}
        </div>
        <div>
          <label htmlFor="title" className={label}>Job title</label>
          <input id="title" value={v.job_title}
            onChange={(e) => set("job_title", e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="site" className={label}>Site</label>
          <select id="site" value={v.site_id}
            onChange={(e) => {
              const site = e.target.value;
              setSaved(false);
              setV((old) => ({
                ...old,
                site_id: site,
                team_id: teams.find((t) => t.site_id === site)?.id ?? "",
              }));
            }}
            className={inputCls}>
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="team" className={label}>Team</label>
          <select id="team" required value={v.team_id}
            onChange={(e) => set("team_id", e.target.value)} className={inputCls}>
            {teamsForSite.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="start" className={label}>Start date</label>
          <input id="start" type="date" value={v.start_date}
            onChange={(e) => set("start_date", e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="role" className={label}>Permission level</label>
          <select id="role" value={v.role} disabled={isSelf || v.role === "admin"}
            onChange={(e) => set("role", e.target.value as EmployeeValues["role"])}
            className={`${inputCls} disabled:opacity-60`}>
            <option value="employee">Employee (sees only their own holidays)</option>
            <option value="manager">Manager (approves for their team)</option>
            {v.role === "admin" && <option value="admin">Administrator</option>}
          </select>
        </div>
        <div>
          <label htmlFor="annual" className={label}>{HOLIDAY_YEAR} annual allowance (days)</label>
          <input id="annual" type="number" step="0.5" min="0" required value={v.annual_days}
            onChange={(e) => set("annual_days", e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="carry" className={label}>Carried over from last year (0–5 days)</label>
          <input id="carry" type="number" step="0.5" min="0" max="5" required value={v.carried_over}
            onChange={(e) => set("carried_over", e.target.value)} className={inputCls} />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-rose-100 p-3 text-sm text-rose-900 dark:bg-rose-900/40 dark:text-rose-100">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100">
          Saved. The change has been recorded in the change log.
        </p>
      )}
      <button type="submit" disabled={busy}
        className="h-12 rounded-lg bg-teal px-8 font-semibold text-white hover:opacity-90 disabled:opacity-50">
        {busy ? "Saving…" : v.id ? "Save changes" : "Add employee"}
      </button>
    </form>
  );
}
