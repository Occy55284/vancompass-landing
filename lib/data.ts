import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
