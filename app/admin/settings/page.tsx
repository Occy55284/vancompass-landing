import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { Card } from "@/components/ui";
import { BankHolidayEditor, RuleSettings, TeamLimits } from "@/components/SettingsForms";
import { getMe } from "@/lib/data";

// Administrator only: the few rules that management can change without a developer.
export default async function SettingsPage() {
  const { supabase, me } = await getMe();
  if (me.role !== "admin") redirect(me.role === "manager" ? "/manager" : "/employee");

  const [teamsR, sitesR, peopleR, settingsR, bhR] = await Promise.all([
    supabase.from("teams").select("id, name, site_id, max_off_at_once").order("name"),
    supabase.from("sites").select("id, name"),
    supabase.from("employees").select("team_id").eq("status", "active"),
    supabase.from("settings").select("key, value"),
    supabase.from("bank_holidays").select("day, name").order("day"),
  ]);

  const siteName = new Map((sitesR.data ?? []).map((s) => [s.id as string, s.name as string]));
  const headcount = new Map<string, number>();
  for (const p of peopleR.data ?? []) headcount.set(p.team_id, (headcount.get(p.team_id) ?? 0) + 1);
  const setting = (key: string) => (settingsR.data ?? []).find((s) => s.key === key)?.value ?? "";

  const teams = (teamsR.data ?? []).map((t) => ({
    id: t.id as string,
    name: t.name as string,
    site: siteName.get(t.site_id) ?? "",
    people: headcount.get(t.id) ?? 0,
    limit: t.max_off_at_once as number,
  }));

  return (
    <>
      <Header role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6">
        <div>
          <h1 className="text-xl font-bold">Settings</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Every change is saved straight away and recorded in the activity log.
          </p>
        </div>

        <Card>
          <h2 className="text-lg font-semibold">How many can be off at once</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600 dark:text-slate-300">
            Each team has a limit. A request that would go over it still goes through, but the manager
            sees a warning before deciding.
          </p>
          <TeamLimits teams={teams} />
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">Request rules</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600 dark:text-slate-300">
            These apply to new requests. Requests already sent are not affected.
          </p>
          <RuleSettings notice={setting("notice_days")} longest={setting("max_consecutive_days")} />
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">Bank holidays</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600 dark:text-slate-300">
            Bank holidays are not counted as holiday days. Changing the list only affects requests sent
            from now on.
          </p>
          <BankHolidayEditor holidays={(bhR.data ?? []).map((b) => ({ day: b.day as string, name: b.name as string }))} />
        </Card>
      </main>
    </>
  );
}
