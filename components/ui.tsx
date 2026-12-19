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
const statusText: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  cancellation_pending: "Cancellation pending",
  cancelled: "Cancelled",
};
const statusStyle: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100",
  approved: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100",
  declined: "bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-100",
  cancellation_pending: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-100",
  cancelled: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[status] ?? ""}`}
    >
      {statusText[status] ?? status}
    </span>
  );
}

// Shared look for text boxes and drop-downs.
export const inputCls =
  "h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-navy dark:border-white/20 dark:bg-[#0b1a28] dark:text-white";
