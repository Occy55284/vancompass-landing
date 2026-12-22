# Holiday Planner database

Supabase project **holiday-planner** (London, eu-west-2). Holds the real staff list (41 people, five teams, 2027 bank holidays),
loaded 22 Dec 2026. No names or personal details are kept in this repo.

## Tables
sites, teams (with "max off at once"), employees (stable `id`, moves teams without losing history),
manager_teams, entitlements (per year), bank_holidays, restricted_pairs, leave_requests,
notifications, audit_log, settings.

## Rules enforced by the database (not just the screens)
- Staff see only their own records; managers see only their teams; Mark (admin) sees all.
- Working days are counted by the server (Mon-Fri, minus bank holidays). 3-14 May 2027 = 9.
- New requests refused for: short notice, too long (only if a longest-request limit is set), no working days, not enough days, crossing a year, overlapping dates.
- Days come off only when a request is approved, exactly once (`decide_request` locks the row).
- Declines need a reason. Other managers' own requests can only be decided by Mark.
- A "restricted pair" (the Head Chef and one named colleague; the administrator and one manager) cannot both be approved for the same dates.
- Cancelling an approved booking needs management approval; days stay deducted until then.
- Anonymous visitors can read nothing.

## Assumptions (open decisions in the plan: change in the `settings` table)
- notice_days = 14 calendar days
- max_consecutive_days = 0, meaning no limit (was 14; removed at the administrator's request on 22 Dec 2026; set a number on the Settings screen to bring it back)
- A request must stay within one calendar year (split it in two otherwise)
- Pending requests do not reduce the balance; the department limit only warns, never blocks
- A restricted pair is blocked at approval time, not at request time

## Tested (then rolled back)
21 checks covering privacy, notice, overlap, double approval, decline reason, self-approval and restricted pairs.

## Sign-in
- Staff sign in with employee number + password. The `staff-login` Edge Function looks up the email on the
  server and returns a session; unknown number, wrong password and switched-off account all give the same message.
- Accounts are created from one-time sign-in links; a person has no login until they use theirs.
- Managers only see their own teams' balances through `visible_balances`; `available_days` is not callable by users.

## Tested end to end (browser, real database)
Signed-out redirect, bad login message, staff cannot open the manager page, notice rule, send request,
manager sees only their team, approve moves balance 25 -> 20, Mark sees all 42 on the planner.

## Not built yet
Year-end rollover, automated tests.

## Employee administration (admin only)
Functions `admin_save_employee`, `admin_set_status` and `admin_adjust_entitlement` do all changes and write to `audit_log`. Admins cannot change their own role or status. Email cannot be changed once a person has a login.

## Sign-in links (no email needed)
On a person's admin page Mark taps "Make a sign-in link" (or "password reset link" if they already have a login) and
copies or shares the message by text/WhatsApp. The link is `/join/<secret>`: one use, 7 days, a new link cancels the old one.
Only a SHA-256 fingerprint of the secret is stored (`setup_links`, no direct access; function `admin_create_setup_link`).
The `staff-setup` Edge Function checks the link and sets the password. Tested: first sign-in, reset, reuse refused,
expired refused, made-up refused, short and mismatched passwords refused, staff cannot open admin pages.

## Install on a phone (PWA)
`app/manifest.ts` makes the app installable ("Add to Home Screen"): name, colours, icons (`public/icon-*.png`).
The manifest is excluded from the sign-in redirect in `proxy.ts` so it loads for signed-out visitors.
There is deliberately no offline cache: staff data is never stored by a service worker.

## Notifications (in-app inbox)
Bell in the top bar (`NotificationBell`) and an inbox at `/notifications`. Database triggers write the notifications:
- new request -> the managers of that person's team (managers' and the administrator's own requests go to the administrator; nobody is told about their own)
- cancellation asked for -> the same people
- decision (approve / decline / cancel) -> the person concerned (written by `decide_request`)
People can only see their own notifications and can only change `read_at` (column-level permission).
Tested in a rolled-back database test (12 checks) and in the browser (request -> manager bell -> read -> approve -> staff bell).

## Exports (managers and admin)
On the Planner page: **Planner (Excel)** (`/export/planner`, one sheet per month, people down the side, days across, A/P/C/BH colours),
**Balances (Excel)** (`/export/balances`: allowance, carried over, adjustment, total, taken, booked, pending, left) and
**Print / save as PDF** (browser print, landscape, forced to light mode). Both downloads accept `?team=<id>` or `all`.
They run as the signed-in person, so the database limits each file to the people they may see (Peter: his team; Mark: everyone).
Staff get a 403; signed-out visitors go to the login page. "Taken" = approved and already finished, "Booked" = approved and still to come.

## Settings (admin only, `/admin/settings`)
Functions `admin_set_team_limit`, `admin_save_setting` (notice_days, max_consecutive_days only), `admin_save_bank_holiday`
and `admin_delete_bank_holiday` make every change and write to `audit_log`. Staff cannot write `settings`, `bank_holidays`
or `teams` at all (table write permissions were removed as well as row-level security). Changing bank holidays only affects
requests sent afterwards: stored day counts on existing requests are not recalculated. Screens read bank holidays from the
database (`getBankHolidays`), so the request preview always matches the server's count.
Tested (rolled back): limits 1-20 only, bad numbers refused, other settings refused, notice change takes effect at once,
bank holiday add/rename/remove changes the day count, staff blocked from every function and from direct writes, audit rows written.
