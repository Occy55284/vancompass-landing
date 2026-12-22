import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { BankHolidays } from "@/lib/days";

export type Me = {
  id: string;
  full_name: string;
  employee_number: string;
  role: "employee" | "manager" | "admin";
  team_id: string;
};

// Finds who is signed in. If nobody is (or the account was switched off), go back to the login page.
export async function getMe() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data } = await supabase
    .from("employees")
    .select("id, full_name, employee_number, role, team_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (!data) redirect("/?reason=inactive");

  return { supabase, me: data as Me };
}

export const isManager = (me: Me) => me.role === "manager" || me.role === "admin";

// The bank holidays the admin has set, as { "2027-05-03": "Early May bank holiday" }.
export async function getBankHolidays(supabase: SupabaseClient): Promise<BankHolidays> {
  const { data } = await supabase.from("bank_holidays").select("day, name");
  return Object.fromEntries((data ?? []).map((b) => [b.day as string, b.name as string]));
}
