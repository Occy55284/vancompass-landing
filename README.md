# Holiday Planner

Staff holiday requests and approvals for 41 employees (London and Newcastle).
See the master build plan (v1.0) for the full scope.

**Status: live.** Sign-in, requests, approvals, the planner, notifications, exports and the settings
screen run against a real Supabase database. The 41 staff were loaded on 22 Dec 2026; their details live
only in the database, never in this repo (see docs/database.md).

## Screens
| Page | Who | What it does |
| --- | --- | --- |
| `/` | everyone | Sign in with employee number + password |
| `/employee` | everyone | Days available, breakdown, own requests, ask to cancel |
| `/request` | everyone | Pick dates, see cost and return date, send (the database re-checks every rule) |
| `/manager` | managers, admin | Team cover, approve / decline (reason required) |
| `/planner` | managers, admin | Monthly grid by team (replaces the Excel planner) |
| `/admin/employees` | admin only | Add, edit, transfer, suspend / archive staff; adjust allowances; send sign-in links; change log |
| `/admin/settings` | admin only | Team "off at once" limits, notice and longest-request rules, bank holidays |

## Signing in
Employee numbers (0001 upwards) are made-up sign-in IDs, not payroll numbers. The administrator sends each person
a one-time link from the Employees page to choose a password. No passwords or staff details are stored in this repo.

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

Still open from the plan's "Decisions before live use": retention, backups and account ownership.
