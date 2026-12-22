// Working-day maths for the holiday year (England & Wales, 2027).
// Rule from the plan: count Monday-Friday, skip weekends and bank holidays.
// The database does the official count; this copy only previews it on screen.

// Bank holidays come from the database (Settings screen), as { "2027-05-03": "Early May bank holiday" }.
export type BankHolidays = Record<string, string>;

// Turns a Date into "2027-05-03". Uses local parts so time zones can't shift it.
export function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isWeekend(d: Date): boolean {
  const day = d.getDay(); // 0 = Sunday, 6 = Saturday
  return day === 0 || day === 6;
}

export function isBankHoliday(d: Date, bankHolidays: BankHolidays): boolean {
  return toKey(d) in bankHolidays;
}

export function isWorkingDay(d: Date, bankHolidays: BankHolidays): boolean {
  return !isWeekend(d) && !isBankHoliday(d, bankHolidays);
}

export type RequestPreview = {
  workingDays: number;
  excluded: { date: string; reason: string }[];
  returnDate: Date;
};

// Counts working days between two dates (both included) and finds the return date.
export function previewRequest(
  startKey: string,
  endKey: string,
  bankHolidays: BankHolidays,
): RequestPreview | null {
  const start = parseKey(startKey);
  const end = parseKey(endKey);
  if (end < start) return null;

  let workingDays = 0;
  const excluded: { date: string; reason: string }[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (isWorkingDay(d, bankHolidays)) {
      workingDays++;
    } else if (isBankHoliday(d, bankHolidays)) {
      excluded.push({ date: toKey(d), reason: bankHolidays[toKey(d)] });
    } else {
      excluded.push({ date: toKey(d), reason: "Weekend" });
    }
  }

  // Return date = the next working day after the last day of leave
  const returnDate = new Date(end);
  do {
    returnDate.setDate(returnDate.getDate() + 1);
  } while (!isWorkingDay(returnDate, bankHolidays));

  return { workingDays, excluded, returnDate };
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
