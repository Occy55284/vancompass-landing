# Holiday Planner

Staff holiday requests and approvals for 42 employees (London and Newcastle).
See the master build plan (v1.0) for the full scope.

**Status: design mock-up.** All data is fictional. There is no login or database yet.

## Screens in the mock-up
| Page | What it shows |
| --- | --- |
| `/` | Sign-in (demo buttons jump to the next screen) |
| `/employee` | Staff dashboard: days available, breakdown, requests |
| `/request` | Pick dates, see working days, return date and balance |
| `/manager` | Team cover and approve / decline (a reason is required to decline) |
| `/planner` | Monthly grid replacing the Excel planner |

## Run it
```
npm install
npm run dev
```
Then open http://localhost:3000

## Tools
Next.js, TypeScript, Tailwind CSS, Lucide icons. Planned next: Supabase (logins and data) and Vercel (hosting).
