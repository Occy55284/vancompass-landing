# Holiday Planner database

Supabase project **holiday-planner** (London, eu-west-2). All data is **fictional**: 42 demo staff
(Mark/Anna/Neto/Peter/Richard "Demo" as the five managers), five teams, 2027 bank holidays.

## Tables
sites, teams (with "max off at once"), employees (stable `id`, moves teams without losing history),
manager_teams, entitlements (per year), bank_holidays, restricted_pairs, leave_requests,
notifications, audit_log, settings.

## Rules enforced by the database (not just the screens)
- Staff see only their own records; managers see only their teams; Mark (admin) sees all.
- Working days are counted by the server (Mon-Fri, minus bank holidays). 3-14 May 2027 = 9.
- New requests refused for: short notice, too long, no working days, not enough days, crossing a year, overlapping dates.
- Days come off only when a request is approved, exactly once (`decide_request` locks the row).
- Declines need a reason. Other managers' own requests can only be decided by Mark.
- A "restricted pair" (e.g. Head Chef + Antonio) cannot both be approved for the same dates.
- Cancelling an approved booking needs management approval; days stay deducted until then.
- Anonymous visitors can read nothing.

## Assumptions (open decisions in the plan: change in the `settings` table)
- notice_days = 14 calendar days
- max_consecutive_days = 14 (first to last day off)
- A request must stay within one calendar year (split it in two otherwise)
- Pending requests do not reduce the balance; the department limit only warns, never blocks
- A restricted pair is blocked at approval time, not at request time

## Tested (then rolled back)
21 checks covering privacy, notice, overlap, double approval, decline reason, self-approval and restricted pairs.

## Not built yet
Sign-in screens connected to Supabase Auth, invitations, emails, PDF/Excel export, year-end rollover.
