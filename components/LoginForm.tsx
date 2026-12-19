"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { createClient } from "@/lib/supabase/client";

// Sign in with employee number + password.
export default function LoginForm({ inactive }: { inactive: boolean }) {
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    inactive ? "Your account is not active. Please speak to your manager." : "",
  );
  const [busy, setBusy] = useState(false);

  // If we were sent here because the account was switched off, end the old session.
  useEffect(() => {
    if (inactive) createClient().auth.signOut();
  }, [inactive]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      // The server looks up the email for this employee number and checks the password.
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/staff-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employee_number: number, password }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Could not sign in. Please try again.");
        return;
      }
      const { error: sessionError } = await createClient().auth.setSession({
        access_token: body.access_token,
        refresh_token: body.refresh_token,
      });
      if (sessionError) {
        setError("Could not sign in. Please try again.");
        return;
      }
      router.push("/home");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-navy">
      <div className="flex justify-end p-4">
        <ThemeToggle />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-navy shadow-xl dark:bg-[#12273a] dark:text-white">
          <div className="mb-6 flex items-center gap-2 text-teal">
            <CalendarDays size={28} aria-hidden />
            <h1 className="text-2xl font-bold text-navy dark:text-white">Holiday Planner</h1>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="emp" className="mb-1 block text-sm font-medium">
                Employee number
              </label>
              <input
                id="emp"
                inputMode="numeric"
                autoComplete="username"
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="pw" className="mb-1 block text-sm font-medium">
                Password
              </label>
              <input
                id="pw"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-rose-100 p-3 text-sm text-rose-900 dark:bg-rose-900/40 dark:text-rose-100">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="h-12 w-full rounded-lg bg-teal font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
            <p className="text-center text-sm text-slate-500 dark:text-slate-300">
              Forgotten your password? Ask your manager to send a reset link.
            </p>
            <p className="rounded-lg bg-teal-soft p-3 text-center text-xs text-navy dark:bg-teal/20 dark:text-white">
              Test system. Demo numbers: <strong>0028</strong> staff, <strong>0004</strong> manager,{" "}
              <strong>0001</strong> administrator.
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
