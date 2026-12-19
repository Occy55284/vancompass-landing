"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { createClient } from "@/lib/supabase/client";
import { inputCls } from "@/components/ui";

// The page a staff member opens from their link: choose a password and you are signed in.
export default function JoinForm({ token }: { token: string }) {
  const router = useRouter();
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/staff-setup`;
  const [state, setState] = useState<"checking" | "ready" | "bad">("checking");
  const [firstName, setFirstName] = useState("");
  const [hasLogin, setHasLogin] = useState(false);
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(action: "check" | "complete") {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, token, password }),
    });
    return { ok: res.ok, body: await res.json() };
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { ok, body } = await call("check");
        if (cancelled) return;
        if (!ok) {
          setError(body.error);
          setState("bad");
          return;
        }
        setFirstName(body.first_name);
        setHasLogin(body.has_login);
        setState("ready");
      } catch {
        if (!cancelled) {
          setError("Could not reach the server. Check your connection and try again.");
          setState("bad");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 10) return setError("Your password needs at least 10 characters.");
    if (password !== again) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      const { ok, body } = await call("complete");
      if (!ok) {
        setError(body.error ?? "Something went wrong. Please try again.");
        return;
      }
      if (body.signed_in) {
        await createClient().auth.setSession({ access_token: body.access_token, refresh_token: body.refresh_token });
        router.push("/home");
        router.refresh();
      } else {
        router.push("/");
      }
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
          {state === "checking" && <p>Checking your link…</p>}
          {state === "bad" && <p role="alert" className="rounded-lg bg-rose-100 p-3 text-sm text-rose-900">{error}</p>}
          {state === "ready" && (
            <form onSubmit={submit} className="space-y-4">
              <p>
                Hi {firstName}. {hasLogin ? "Choose a new password." : "Choose a password to finish setting up."}
              </p>
              <div>
                <label htmlFor="pw1" className="mb-1 block text-sm font-medium">New password (at least 10 characters)</label>
                <input id="pw1" type="password" autoComplete="new-password" required value={password}
                  onChange={(e) => setPassword(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="pw2" className="mb-1 block text-sm font-medium">Type it again</label>
                <input id="pw2" type="password" autoComplete="new-password" required value={again}
                  onChange={(e) => setAgain(e.target.value)} className={inputCls} />
              </div>
              {error && <p role="alert" className="rounded-lg bg-rose-100 p-3 text-sm text-rose-900">{error}</p>}
              <button type="submit" disabled={busy}
                className="h-12 w-full rounded-lg bg-teal font-semibold text-white hover:opacity-90 disabled:opacity-50">
                Save password and sign in
              </button>
              <p className="text-center text-xs text-slate-500 dark:text-slate-300">
                After this you sign in with your employee number and this password.
              </p>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
