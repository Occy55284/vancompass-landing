import Link from "next/link";
import { LogoIcon } from "./Logo";
import ThemeToggle from "./ThemeToggle";
import SignOutButton from "./SignOutButton";
import NotificationBell from "./NotificationBell";

type Props = {
  role: "employee" | "manager" | "admin";
  name: string;
};

const staffLinks = [
  { href: "/employee", label: "Home" },
  { href: "/request", label: "Request" },
];
const managerLinks = [
  { href: "/manager", label: "Dashboard" },
  { href: "/planner", label: "Planner" },
  { href: "/employee", label: "My holidays" },
  { href: "/request", label: "Request" },
];

// Top bar shown on every screen after sign-in. Managers get extra links.
export default function Header({ role, name }: Props) {
  const links =
    role === "employee"
      ? staffLinks
      : role === "admin"
        ? [...managerLinks.slice(0, 2), { href: "/admin/employees", label: "Employees" }, { href: "/admin/settings", label: "Settings" }, ...managerLinks.slice(2)]
        : managerLinks;
  return (
    <header className="bg-navy text-white print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-3 px-4 py-2">
        <Link href="/home" className="flex items-center gap-2 py-2 font-semibold">
          <LogoIcon size={28} />
          Holiday Planner
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-3 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
            >
              {l.label}
            </Link>
          ))}
          <NotificationBell />
          <ThemeToggle />
          <SignOutButton />
        </nav>
      </div>
      <p className="bg-teal px-4 py-1 text-center text-xs">
        Signed in as {name}
      </p>
    </header>
  );
}
