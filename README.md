# Holiday Planner

Staff holiday requests and approvals for 42 employees (London and Newcastle).
See the master build plan (v1.0) for the full scope.

**Status: working test system on fictional data.** Sign-in, requests, approvals and the planner
run against a real Supabase database. No real staff data yet (see docs/database.md).

## Screens
| Page | Who | What it does |
| --- | --- | --- |
| `/` | everyone | Sign in with employee number + password |
| `/employee` | everyone | Days available, breakdown, own requests, ask to cancel |
| `/request` | everyone | Pick dates, see cost and return date, send (the database re-checks every rule) |
| `/manager` | managers, admin | Team cover, approve / decline (reason required) |
| `/planner` | managers, admin | Monthly grid by team (replaces the Excel planner) |
| `/admin/employees` | admin only | Add, edit, transfer, suspend / archive staff; adjust allowances; change log |

## Test sign-ins (fictional)
Employee numbers: `0028` staff, `0004` manager (Peter, Kitchen), `0001` administrator (Mark).
The password is not stored in the repo.

## Run it
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the publishable key
3. `npm run dev`, then open http://localhost:3000

## How it fits together
- **Next.js + TypeScript + Tailwind**: the screens (`app/`, `components/`)
- **Supabase**: logins, data and the rules (see `docs/database.md`)
- **`staff-login` Supabase Edge Function**: turns an employee number into a sign-in, with one vague error for every failure
- `proxy.ts` keeps sign-ins fresh and sends signed-out visitors to the login page
- **Vercel**: hosting. Needs the two `NEXT_PUBLIC_SUPABASE_*` settings from `.env.example`.

Before real staff use this: remove the demo-number hint on the login page, replace the demo accounts, and finish the "Decisions before live use" list in the plan.
