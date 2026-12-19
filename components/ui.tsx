import type { Status } from "@/lib/mock";

// A white (or dark) rounded box used to group content.
export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#12273a] ${className}`}
    >
      {children}
    </section>
  );
}

// Status label. Always text + colour, so it works without relying on colour alone.
const statusStyle: Record<Status, string> = {
  Approved: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100",
  Pending: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100",
  Declined: "bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-100",
  "Cancellation pending":
    "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-100",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[status]}`}
    >
      {status}
    </span>
  );
}
