import Link from "next/link";
import { CalendarDays } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

type Props = {
  role: "employee" | "manager";
};

const staffLinks = [
  { href: "/employee", label: "Home" },
  { href: "/request", label: "Request" },
];
const managerLinks = [
  { href: "/manager", label: "Dashboard" },
  { href: "/planner", label: "Planner" },
];

// Top bar shown on every screen after sign-in.
export default function Header({ role }: Props) {
  const links = role === "manager" ? managerLinks : staffLinks;
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <CalendarDays size={22} aria-hidden />
          Holiday Planner
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-2 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
            >
              {l.label}
            </Link>
          ))}
          <ThemeToggle />
        </nav>
      </div>
      <p className="bg-teal px-4 py-1 text-center text-xs">
        Design mock-up · fictional data only
      </p>
    </header>
  );
}
