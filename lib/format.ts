import { parseKey } from "@/lib/days";

// "2027-07-12", "2027-07-16"  ->  "12–16 Jul 2027"
export function formatRange(start: string, end: string): string {
  const a = parseKey(start);
  const b = parseKey(end);
  const my = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  if (start === end) return `${a.getDate()} ${my(a)}`;
  if (my(a) === my(b)) return `${a.getDate()}–${b.getDate()} ${my(b)}`;
  const full = (d: Date) =>
    d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${full(a)} – ${full(b)}`;
}
