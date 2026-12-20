import Header from "@/components/Header";
import NotificationList from "@/components/NotificationList";
import { Card } from "@/components/ui";
import { getMe } from "@/lib/data";

export const metadata = { title: "Notifications · Holiday Planner" };

export default async function NotificationsPage() {
  const { supabase, me } = await getMe();
  // The database only lets people see their own notifications.
  const { data } = await supabase
    .from("notifications")
    .select("id, message, link, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <>
      <Header role={me.role} name={me.full_name} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold">Notifications</h1>
        <Card>
          <NotificationList initial={data ?? []} />
        </Card>
      </main>
    </>
  );
}
