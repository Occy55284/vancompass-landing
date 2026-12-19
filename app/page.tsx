import Link from "next/link";
import { CalendarDays } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

// Screen 1: sign-in. (Mock-up only: the buttons just jump to the next screen.)
export default function Login() {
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
          <form className="space-y-4">
            <div>
              <label htmlFor="emp" className="mb-1 block text-sm font-medium">
                Employee number
              </label>
              <input
                id="emp"
                inputMode="numeric"
                placeholder="e.g. 0042"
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
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white"
              />
            </div>
            <Link
              href="/employee"
              className="block h-12 rounded-lg bg-teal text-center font-semibold leading-[3rem] text-white hover:opacity-90"
            >
              Sign in as staff (demo)
            </Link>
            <Link
              href="/manager"
              className="block h-12 rounded-lg border border-teal text-center font-semibold leading-[3rem] text-teal hover:bg-teal-soft dark:hover:bg-white/10"
            >
              Sign in as manager (demo)
            </Link>
            <p className="text-center text-sm text-slate-500 dark:text-slate-300">
              Forgotten your password? We&apos;ll email a secure link.
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
