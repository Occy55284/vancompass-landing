import Link from "next/link";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import EmployeeForm from "@/components/EmployeeForm";
import { Card } from "@/components/ui";
import { getMe } from "@/lib/data";

export default async function NewEmployee() {
  const { supabase, me } = await getMe();
  if (me.role !== "admin") redirect(me.role === "manager" ? "/manager" : "/employee");

  const [sitesR, teamsR] = await Promise.all([
    supabase.from("sites").select("id, name").order("name"),
    supabase.from("teams").select("id, name, site_id").order("name"),
  ]);
  const sites = sitesR.data ?? [];
  const teams = teamsR.data ?? [];
  const firstSite = sites[0]?.id ?? "";

  return (
    <>
      <Header role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-6">
        <Link href="/admin/employees" className="text-sm text-teal underline">← All employees</Link>
        <h1 className="text-xl font-bold">Add employee</h1>
        <Card>
          <EmployeeForm
            isSelf={false}
            sites={sites}
            teams={teams}
            initial={{
              id: null, employee_number: "", full_name: "", email: "", job_title: "", start_date: "",
              site_id: firstSite,
              team_id: teams.find((t) => t.site_id === firstSite)?.id ?? "",
              role: "employee", annual_days: "25", carried_over: "0", hasLogin: false,
            }}
          />
        </Card>
        <p className="text-sm text-slate-500 dark:text-slate-300">
          Invitation emails aren&apos;t built yet, so a new person can&apos;t sign in until that is added.
        </p>
      </main>
    </>
  );
}
