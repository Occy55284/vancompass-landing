import type { SupabaseClient } from "@supabase/supabase-js";
import { HOLIDAY_YEAR } from "@/lib/config";

// Loads everything the Excel downloads need. It runs as the signed-in person,
// so the database itself limits it to the people they are allowed to see.
export type ExportPerson = {
  id: string;
  employee_number: string;
  full_name: string;
  team: string;
  team_id: string;
  job_title: string | null;
};
export type ExportRequest = {
  employee_id: string;
  start_date: string;
  end_date: string;
  working_days: number;
  status: string;
};
export type ExportEntitlement = {
  employee_id: string;
  annual_days: number;
  carried_over: number;
  adjustment_days: number;
};

export async function loadExportData(supabase: SupabaseClient, team: string | null) {
  const yearStart = `${HOLIDAY_YEAR}-01-01`;
  const yearEnd = `${HOLIDAY_YEAR}-12-31`;
  const [empsR, reqsR, entR, bhR, teamsR] = await Promise.all([
    supabase
      .from("employees")
      .select("id, employee_number, full_name, team_id, job_title")
      .eq("status", "active"),
    supabase
      .from("leave_requests")
      .select("employee_id, start_date, end_date, working_days, status")
      .in("status", ["pending", "approved", "cancellation_pending"])
      .lte("start_date", yearEnd)
      .gte("end_date", yearStart),
    supabase
      .from("entitlements")
      .select("employee_id, annual_days, carried_over, adjustment_days")
      .eq("year", HOLIDAY_YEAR),
    supabase.from("bank_holidays").select("day"),
    supabase.from("teams").select("id, name"),
  ]);
  const failed = empsR.error ?? reqsR.error ?? entR.error ?? bhR.error ?? teamsR.error;
  if (failed) throw new Error(`Could not load the data: ${failed.message}`);

  const teamName = new Map((teamsR.data ?? []).map((t) => [t.id as string, t.name as string]));
  const people: ExportPerson[] = ((empsR.data ?? []) as Omit<ExportPerson, "team">[])
    .map((e) => ({ ...e, team: teamName.get(e.team_id) ?? "" }))
    .filter((p) => !team || team === "all" || p.team_id === team)
    .sort((a, b) => a.team.localeCompare(b.team) || a.full_name.localeCompare(b.full_name));

  return {
    people,
    requests: (reqsR.data ?? []) as ExportRequest[],
    entitlements: new Map(
      ((entR.data ?? []) as ExportEntitlement[]).map((e) => [e.employee_id, e]),
    ),
    bankHolidays: new Set((bhR.data ?? []).map((b) => b.day as string)),
  };
}

// Sends an Excel file back to the browser as a download.
export function excelResponse(buffer: ArrayBuffer | Uint8Array, filename: string) {
  return new Response(buffer as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
