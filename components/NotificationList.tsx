"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Item = { id: string; message: string; link: string | null; read_at: string | null; created_at: string };

// The inbox. Tapping a notification marks it as read and takes you to the right screen.
export default function NotificationList({ initial }: { initial: Item[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [error, setError] = useState("");
  const unread = items.filter((i) => !i.read_at).length;

  function tellBell() {
    window.dispatchEvent(new Event("notifications-changed"));
  }

  async function open(item: Item) {
    if (!item.read_at) {
      const { error } = await createClient()
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", item.id);
      if (error) {
        setError("Could not update that notification. Please try again.");
        return;
      }
      setItems((list) => list.map((i) => (i.id === item.id ? { ...i, read_at: new Date().toISOString() } : i)));
      tellBell();
    }
    if (item.link) router.push(item.link);
  }

  async function markAll() {
    setError("");
    const { error } = await createClient()
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null);
    if (error) {
      setError("Could not update your notifications. Please try again.");
      return;
    }
    const now = new Date().toISOString();
    setItems((list) => list.map((i) => (i.read_at ? i : { ...i, read_at: now })));
    tellBell();
  }

  if (items.length === 0) {
    return <p className="text-sm">Nothing here yet. You&apos;ll see updates about holiday requests here.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm" role="status">{unread === 0 ? "You're all caught up." : `${unread} unread`}</p>
        {unread > 0 && (
          <button type="button" onClick={markAll}
            className="h-11 rounded-lg border border-teal px-4 text-sm font-semibold text-teal">
            Mark all as read
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-100 p-3 text-sm text-rose-900 dark:bg-rose-900/40 dark:text-rose-100">{error}</p>
      )}
      <ul className="divide-y divide-slate-200 dark:divide-white/10">
        {items.map((i) => (
          <li key={i.id}>
            <button type="button" onClick={() => open(i)}
              className={`flex w-full items-start gap-3 py-3 text-left ${i.read_at ? "opacity-70" : ""}`}>
              <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${i.read_at ? "bg-transparent" : "bg-orange-500"}`} />
              <span className="min-w-0">
                <span className={`block text-sm ${i.read_at ? "" : "font-semibold"}`}>
                  {!i.read_at && <span className="sr-only">Unread: </span>}
                  {i.message}
                </span>
                <span className="block text-xs text-slate-500 dark:text-slate-300">
                  {new Date(i.created_at).toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "medium", timeStyle: "short" })}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
