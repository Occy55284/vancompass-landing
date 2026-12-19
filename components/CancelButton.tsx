"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Employee cancels a booking. Pending ones go straight away; approved ones need management approval.
export default function CancelButton({ id, approved }: { id: string; approved: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    const ok = window.confirm(
      approved
        ? "Ask to cancel this approved holiday? Your days stay booked until a manager agrees."
        : "Cancel this request?",
    );
    if (!ok) return;
    setBusy(true);
    setError("");
    const { error } = await createClient().rpc("request_cancellation", { p_request: id });
    setBusy(false);
    if (error) setError(error.message);
    else router.refresh();
  }

  return (
    <div className="mt-2">
      <button
        onClick={cancel}
        disabled={busy}
        className="h-10 rounded-lg border border-slate-400 px-3 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 dark:border-white/30 dark:hover:bg-white/10"
      >
        {approved ? "Ask to cancel" : "Cancel request"}
      </button>
      {error && <p role="alert" className="mt-1 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
    </div>
  );
}
