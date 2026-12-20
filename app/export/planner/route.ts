import ExcelJS from "exceljs";
import { getMe, isManager } from "@/lib/data";
import { HOLIDAY_YEAR } from "@/lib/config";
import { isWeekend, toKey } from "@/lib/days";
import { excelResponse, loadExportData } from "@/lib/exportData";

const FILL = {
  approved: { argb: "FF0F8A7E" },
  pending: { argb: "FFFBBF24" },
  cancellation_pending: { argb: "FFA78BFA" },
  weekend: { argb: "FFCBD5E1" },
  bankHoliday: { argb: "FF7DD3FC" },
  header: { argb: "FF12304A" },
} as const;
const LETTER: Record<string, string> = { approved: "A", pending: "P", cancellation_pending: "C" };

// Excel download of the planner: one sheet per month, people down the side, days across.
export async function GET(request: Request) {
  const { supabase, me } = await getMe();
  if (!isManager(me)) return new Response("Managers only", { status: 403 });

  const team = new URL(request.url).searchParams.get("team");
  const { people, requests, bankHolidays } = await loadExportData(supabase, team);

  const wb = new ExcelJS.Workbook();
  wb.title = `Holiday Planner ${HOLIDAY_YEAR}`;

  // First sheet: the key, so the colours make sense to anyone who opens the file.
  const key = wb.addWorksheet("Key");
  key.columns = [{ width: 8 }, { width: 40 }];
  const keyRows: [string, string, keyof typeof FILL | null][] = [
    ["A", "Approved holiday", "approved"],
    ["P", "Pending (waiting for a decision)", "pending"],
    ["C", "Cancellation pending", "cancellation_pending"],
    ["BH", "Bank holiday", "bankHoliday"],
    ["", "Weekend", "weekend"],
  ];
  key.addRow([`Holiday Planner ${HOLIDAY_YEAR}`]).font = { bold: true, size: 14 };
  key.addRow([`Made ${new Date().toLocaleDateString("en-GB")}`]);
  key.addRow([]);
  for (const [letter, text, fill] of keyRows) {
    const row = key.addRow([letter, text]);
    if (fill) {
      row.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: FILL[fill] };
      row.getCell(1).alignment = { horizontal: "center" };
    }
  }

  for (let month = 0; month < 12; month++) {
    const daysInMonth = new Date(HOLIDAY_YEAR, month + 1, 0).getDate();
    const name = new Date(HOLIDAY_YEAR, month, 1).toLocaleDateString("en-GB", { month: "long" });
    const ws = wb.addWorksheet(name, {
      views: [{ state: "frozen", xSplit: 2, ySplit: 2 }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });
    ws.getColumn(1).width = 26;
    ws.getColumn(2).width = 16;
    for (let d = 1; d <= daysInMonth; d++) ws.getColumn(2 + d).width = 4.5;
    ws.getColumn(3 + daysInMonth).width = 12;

    // Two header rows: day number, then weekday letter.
    const dayRow = ["Name", "Team"];
    const wdRow = ["", ""];
    for (let d = 1; d <= daysInMonth; d++) {
      dayRow.push(String(d));
      wdRow.push(new Date(HOLIDAY_YEAR, month, d).toLocaleDateString("en-GB", { weekday: "narrow" }));
    }
    dayRow.push("Days off");
    wdRow.push("");
    for (const r of [ws.addRow(dayRow), ws.addRow(wdRow)]) {
      r.font = { bold: true, color: { argb: "FFFFFFFF" } };
      r.alignment = { horizontal: "center" };
      r.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: FILL.header }));
      r.getCell(1).alignment = { horizontal: "left" };
      r.getCell(2).alignment = { horizontal: "left" };
    }

    for (const p of people) {
      const mine = requests.filter((r) => r.employee_id === p.id);
      const row = ws.addRow([p.full_name, p.team]);
      let off = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(HOLIDAY_YEAR, month, d);
        const dayKey = toKey(date);
        const cell = row.getCell(2 + d);
        cell.alignment = { horizontal: "center" };
        const req = mine.find((r) => r.start_date <= dayKey && r.end_date >= dayKey);
        if (bankHolidays.has(dayKey)) {
          cell.value = "BH";
          cell.fill = { type: "pattern", pattern: "solid", fgColor: FILL.bankHoliday };
        } else if (isWeekend(date)) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: FILL.weekend };
        } else if (req) {
          cell.value = LETTER[req.status];
          cell.fill = { type: "pattern", pattern: "solid", fgColor: FILL[req.status as keyof typeof FILL] };
          if (req.status === "approved") cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
          else cell.font = { bold: true };
          off++;
        }
      }
      const total = row.getCell(3 + daysInMonth);
      total.value = off;
      total.alignment = { horizontal: "center" };
      total.font = { bold: true };
    }
  }

  const buffer = await wb.xlsx.writeBuffer();
  return excelResponse(buffer, `holiday-planner-${HOLIDAY_YEAR}-planner.xlsx`);
}
