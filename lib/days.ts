// Working-day maths for the holiday year (England & Wales, 2027).
// Rule from the plan: count Monday-Friday, skip weekends and bank holidays.

export const BANK_HOLIDAYS_2027: Record<string, string> = {
  "2027-01-01": "New Year's Day",
  "2027-03-26": "Good Friday",
  "2027-03-29": "Easter Monday",
  "2027-05-03": "Early May bank holiday",
  "2027-05-31": "Spring bank holiday",
  "2027-08-30": "Summer bank holiday",
  "2027-12-27": "Christmas Day (substitute day)",
  "2027-12-28": "Boxing Day (substitute day)",
};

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

export function isBankHoliday(d: Date): boolean {
  return toKey(d) in BANK_HOLIDAYS_2027;
}

export function isWorkingDay(d: Date): boolean {
  return !isWeekend(d) && !isBankHoliday(d);
}

export type RequestPreview = {
  workingDays: number;
  excluded: { date: string; reason: string }[];
  returnDate: Date;
};

// Counts working days between two dates (both included) and finds the return date.
export function previewRequest(startKey: string, endKey: string): RequestPreview | null {
  const start = parseKey(startKey);
  const end = parseKey(endKey);
  if (end < start) return null;

  let workingDays = 0;
  const excluded: { date: string; reason: string }[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (isWorkingDay(d)) {
      workingDays++;
    } else if (isBankHoliday(d)) {
      excluded.push({ date: toKey(d), reason: BANK_HOLIDAYS_2027[toKey(d)] });
    } else {
      excluded.push({ date: toKey(d), reason: "Weekend" });
    }
  }

  // Return date = the next working day after the last day of leave
  const returnDate = new Date(end);
  do {
    returnDate.setDate(returnDate.getDate() + 1);
  } while (!isWorkingDay(returnDate));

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
