import Header from "@/components/Header";
import { Card } from "@/components/ui";
import { BANK_HOLIDAYS_2027, isWeekend, toKey } from "@/lib/days";
import { plannerPeople } from "@/lib/mock";

// Screen 5: the planner. Replaces the Excel sheet: names across the top, dates down the left.
export default function Planner() {
  const days = Array.from({ length: 31 }, (_, i) => new Date(2027, 4, i + 1)); // May 2027

  function cellFor(personIdx: number, dayNum: number) {
    return plannerPeople[personIdx].away.find((a) => dayNum >= a.from && dayNum <= a.to);
  }

  return (
    <>
      <Header role="manager" />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 py-6">
        <h1 className="text-xl font-bold">Planner · May 2027 · London Kitchen</h1>

        <ul className="flex flex-wrap gap-4 text-sm" aria-label="Key">
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-teal" /> Approved (A)</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-amber-400" /> Pending (P)</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-slate-300 dark:bg-slate-600" /> Weekend</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-sky-300 dark:bg-sky-700" /> Bank holiday (BH)</li>
        </ul>

        <Card className="overflow-x-auto p-0">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-white p-2 text-left dark:bg-[#12273a]">Date</th>
                {plannerPeople.map((p) => (
                  <th key={p.name} className="p-2 text-left">
                    {p.name}
                    <span className="block text-xs font-normal text-slate-500 dark:text-slate-300">
                      {p.balance} days left
                    </span>
                  </th>
                ))}
                <th className="p-2 text-left">Away</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const num = d.getDate();
                const weekend = isWeekend(d);
                const bh = toKey(d) in BANK_HOLIDAYS_2027;
                const awayCount = plannerPeople.filter((_, i) => cellFor(i, num) && !weekend && !bh).length;
                const atLimit = awayCount >= 2;
                return (
                  <tr key={num} className="border-t border-slate-200 dark:border-white/10">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 whitespace-nowrap bg-white p-2 text-left font-medium dark:bg-[#12273a]"
                    >
                      {d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })}
                    </th>
                    {plannerPeople.map((p, i) => {
                      const a = cellFor(i, num);
                      let cls = "";
                      let label = "";
                      if (bh) { cls = "bg-sky-300 dark:bg-sky-700"; label = "BH"; }
                      else if (weekend) { cls = "bg-slate-300 dark:bg-slate-600"; }
                      else if (a) {
                        cls = a.status === "Approved" ? "bg-teal text-white" : "bg-amber-400 text-navy";
                        label = a.status === "Approved" ? "A" : "P";
                      }
                      return (
                        <td key={p.name} className={`p-2 text-center font-semibold ${cls}`}>
                          {label}
                        </td>
                      );
                    })}
                    <td className={`p-2 font-semibold ${atLimit ? "text-amber-700 dark:text-amber-300" : ""}`}>
                      {awayCount} of 2{atLimit ? " ⚠" : ""}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </main>
    </>
  );
}
