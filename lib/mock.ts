// FICTIONAL data for the design mock-up. No real staff records.

export const me = {
  name: "Sam Taylor",
  employeeNumber: "0042",
  team: "London Kitchen",
  allowance: 25,
  carriedOver: 5,
  taken: 8,
  upcoming: 7,
  pending: 4,
};

export const available =
  me.allowance + me.carriedOver - me.taken - me.upcoming; // 15 (matches the plan's example)

export type Status = "Approved" | "Pending" | "Declined" | "Cancellation pending";

export const myRequests: {
  ref: string;
  dates: string;
  days: number;
  status: Status;
  note?: string;
}[] = [
  { ref: "HP-2027-0031", dates: "12–16 Jul 2027", days: 5, status: "Pending" },
  { ref: "HP-2027-0019", dates: "3–14 May 2027", days: 9, status: "Approved" },
  { ref: "HP-2027-0012", dates: "22–23 Feb 2027", days: 2, status: "Approved" },
  {
    ref: "HP-2027-0008",
    dates: "1–5 Feb 2027",
    days: 5,
    status: "Declined",
    note: "Two other kitchen staff already off that week.",
  },
];

export const departments = [
  { name: "London Management", approver: "Mark", limit: 2 },
  { name: "London Retail FOH", approver: "Anna", limit: 2 },
  { name: "London Hospitality", approver: "Neto", limit: 2 },
  { name: "London Kitchen", approver: "Peter", limit: 2 },
  { name: "Newcastle team", approver: "Richard", limit: 1 },
];

export const pendingForManager = [
  {
    ref: "HP-2027-0031",
    who: "Sam Taylor",
    team: "London Kitchen",
    dates: "12–16 Jul 2027",
    days: 5,
    balance: 15,
    cover: "1 of 2 already off on 14 Jul",
  },
  {
    ref: "HP-2027-0033",
    who: "Jo Barker",
    team: "London Kitchen",
    dates: "14–15 Jul 2027",
    days: 2,
    balance: 9,
    cover: "Would reach the limit (2 of 2)",
  },
  {
    ref: "HP-2027-0034",
    who: "Priya Nair",
    team: "London Kitchen",
    dates: "2–6 Aug 2027",
    days: 5,
    balance: 21,
    cover: "No clashes",
  },
];

// Planner: who is away in May 2027 (fictional)
export const plannerPeople: {
  name: string;
  balance: number;
  away: { from: number; to: number; status: "Approved" | "Pending" }[];
}[] = [
  { name: "Sam Taylor", balance: 15, away: [{ from: 3, to: 14, status: "Approved" }] },
  { name: "Jo Barker", balance: 9, away: [{ from: 10, to: 14, status: "Approved" }] },
  { name: "Priya Nair", balance: 21, away: [{ from: 24, to: 28, status: "Pending" }] },
  { name: "Luca Rossi", balance: 12, away: [{ from: 17, to: 18, status: "Approved" }] },
  { name: "Amy Clarke", balance: 18, away: [] },
];
