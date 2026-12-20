import ExcelJS from "exceljs";
import { getMe, isManager } from "@/lib/data";
import { HOLIDAY_YEAR } from "@/lib/config";
import { toKey } from "@/lib/days";
import { excelResponse, loadExportData } from "@/lib/exportData";

// Excel download of everyone's holiday balance for the year.
// Left = allowance (+ carry-over + adjustments) minus approved days, the same sum the app uses.
export async function GET(request: Request) {
  const { supabase, me } = await getMe();
  if (!isManager(me)) return new Response("Managers only", { status: 403 });

  const team = new URL(request.url).searchParams.get("team");
  const { people, requests, entitlements } = await loadExportData(supabase, team);
  const today = toKey(new Date());

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(`Balances ${HOLIDAY_YEAR}`, {
    views: [{ state: "frozen", xSplit: 2, ySplit: 1 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  ws.columns = [
    { header: "Name", width: 26 },
    { header: "Number", width: 9 },
    { header: "Team", width: 20 },
    { header: "Allowance", width: 11 },
    { header: "Carried over", width: 13 },
    { header: "Adjustment", width: 12 },
    { header: "Total", width: 8 },
    { header: "Taken", width: 8 },
    { header: "Booked", width: 9 },
    { header: "Pending", width: 9 },
    { header: "Left", width: 8 },
  ];
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.eachCell((c) => {
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF12304A" } };
    c.alignment = { horizontal: Number(c.col) > 3 ? "center" : "left" };
  });

  for (const p of people) {
    const ent = entitlements.get(p.id);
    const mine = requests.filter(
      (r) => r.employee_id === p.id && Number(r.start_date.slice(0, 4)) === HOLIDAY_YEAR,
    );
    const sum = (list: typeof mine) => list.reduce((n, r) => n + Number(r.working_days), 0);
    // "Taken" = approved and already finished; "Booked" = approved and still to come.
    const approved = mine.filter((r) => r.status === "approved" || r.status === "cancellation_pending");
    const taken = sum(approved.filter((r) => r.end_date < today));
    const booked = sum(approved.filter((r) => r.end_date >= today));
    const pending = sum(mine.filter((r) => r.status === "pending"));
    const total = ent ? Number(ent.annual_days) + Number(ent.carried_over) + Number(ent.adjustment_days) : 0;
    const row = ws.addRow([
      p.full_name,
      p.employee_number,
      p.team,
      ent ? Number(ent.annual_days) : 0,
      ent ? Number(ent.carried_over) : 0,
      ent ? Number(ent.adjustment_days) : 0,
      total,
      taken,
      booked,
      pending,
      total - taken - booked,
    ]);
    row.eachCell((c) => { if (Number(c.col) > 3) c.alignment = { horizontal: "center" }; });
    row.getCell(11).font = { bold: true };
  }

  ws.addRow([]);
  ws.addRow([
    `Taken = approved days already finished. Booked = approved days still to come. Pending = waiting for a decision (not yet taken off the balance). Made ${new Date().toLocaleDateString("en-GB")}.`,
  ]).font = { italic: true };

  const buffer = await wb.xlsx.writeBuffer();
  return excelResponse(buffer, `holiday-planner-${HOLIDAY_YEAR}-balances.xlsx`);
}
