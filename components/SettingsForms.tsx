"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { inputCls } from "@/components/ui";
import { parseKey } from "@/lib/days";

const btn =
  "h-11 rounded-lg bg-teal px-5 text-sm font-semibold text-white disabled:opacity-50";
const ghost =
  "h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/10";

function Message({ ok, error }: { ok: string; error: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
      {ok && !error && (
        <p role="status" className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          {ok}
        </p>
      )}
    </>
  );
}

// ---- Team limits -----------------------------------------------------------------------------

type Team = { id: string; name: string; site: string; people: number; limit: number };

function TeamRow({ team }: { team: Team }) {
  const router = useRouter();
  const [value, setValue] = useState(String(team.limit));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const changed = value !== String(team.limit);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOk("");
    const { error } = await createClient().rpc("admin_set_team_limit", {
      p_team: team.id,
      p_limit: Number(value),
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setOk("Saved.");
    router.refresh();
  }

  return (
    <li className="py-3">
      <form onSubmit={save} className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <div className="font-medium">{team.name}</div>
          <div className="text-sm text-slate-600 dark:text-slate-300">
            {team.site} · {team.people} {team.people === 1 ? "person" : "people"}
          </div>
        </div>
        <label className="text-sm">
          <span className="mb-1 block">Off at once</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            value={value}
            onChange={(e) => {
              setOk("");
              setValue(e.target.value);
            }}
            className={`${inputCls} w-24!`}
          />
        </label>
        <button type="submit" disabled={busy || !changed} className={btn}>
          Save
        </button>
      </form>
      <Message ok={ok} error={error} />
    </li>
  );
}

export function TeamLimits({ teams }: { teams: Team[] }) {
  return (
    <ul className="divide-y divide-slate-200 dark:divide-white/10">
      {teams.map((t) => (
        <TeamRow key={t.id} team={t} />
      ))}
    </ul>
  );
}

// ---- Request rules ---------------------------------------------------------------------------

function RuleRow({
  settingKey,
  label,
  help,
  initial,
  min,
  max,
}: {
  settingKey: string;
  label: string;
  help: string;
  initial: string;
  min: number;
  max: number;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOk("");
    const { error } = await createClient().rpc("admin_save_setting", {
      p_key: settingKey,
      p_value: value.trim(),
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setOk("Saved.");
    router.refresh();
  }

  return (
    <li className="py-3">
      <form onSubmit={save} className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label htmlFor={settingKey} className="font-medium">
            {label}
          </label>
          <div className="text-sm text-slate-600 dark:text-slate-300">{help}</div>
        </div>
        <input
          id={settingKey}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            setOk("");
            setValue(e.target.value);
          }}
          className={`${inputCls} w-24!`}
        />
        <button type="submit" disabled={busy || value === initial} className={btn}>
          Save
        </button>
      </form>
      <Message ok={ok} error={error} />
    </li>
  );
}

export function RuleSettings({ notice, longest }: { notice: string; longest: string }) {
  return (
    <ul className="divide-y divide-slate-200 dark:divide-white/10">
      <RuleRow
        settingKey="notice_days"
        label="Notice needed (days)"
        help="How many days before the first day off a request must be sent."
        initial={notice}
        min={0}
        max={90}
      />
      <RuleRow
        settingKey="max_consecutive_days"
        label="Longest single request (days)"
        help="From the first to the last day off, counting weekends. Enter 0 for no limit."
        initial={longest}
        min={0}
        max={366}
      />
    </ul>
  );
}

// ---- Bank holidays ---------------------------------------------------------------------------

type Holiday = { day: string; name: string };

const nice = (day: string) =>
  parseKey(day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export function BankHolidayEditor({ holidays }: { holidays: Holiday[] }) {
  const router = useRouter();
  const [day, setDay] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const editing = holidays.some((h) => h.day === day);

  function done(message: string, clashes: number) {
    setOk(
      clashes > 0
        ? `${message} ${clashes} existing request${clashes === 1 ? "" : "s"} cover${clashes === 1 ? "s" : ""} this day. Their day counts are not changed.`
        : message,
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOk("");
    const { data, error } = await createClient().rpc("admin_save_bank_holiday", {
      p_day: day,
      p_name: name,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    done(editing ? "Name updated." : "Bank holiday added.", Number(data ?? 0));
    setDay("");
    setName("");
    router.refresh();
  }

  async function remove(h: Holiday) {
    if (!window.confirm(`Remove ${h.name} (${nice(h.day)})? It will count as a normal working day for new requests.`)) return;
    setBusy(true);
    setError("");
    setOk("");
    const { data, error } = await createClient().rpc("admin_delete_bank_holiday", { p_day: h.day });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    done("Bank holiday removed.", Number(data ?? 0));
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {holidays.length === 0 ? (
        <p className="text-sm">No bank holidays are set.</p>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-white/10">
          {holidays.map((h) => (
            <li key={h.day} className="flex flex-wrap items-center gap-3 py-2">
              <div className="min-w-48 flex-1">
                <div className="font-medium">{h.name}</div>
                <div className="text-sm text-slate-600 dark:text-slate-300">{nice(h.day)}</div>
              </div>
              <button
                type="button"
                className={ghost}
                disabled={busy}
                onClick={() => {
                  setDay(h.day);
                  setName(h.name);
                  setOk("");
                  setError("");
                }}
              >
                Rename
              </button>
              <button type="button" className={ghost} disabled={busy} onClick={() => remove(h)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={save} className="space-y-3 rounded-lg bg-slate-50 p-4 dark:bg-white/5">
        <h3 className="font-medium">{editing ? "Rename a bank holiday" : "Add a bank holiday"}</h3>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="mb-1 block">Date</span>
            <input type="date" required value={day} onChange={(e) => setDay(e.target.value)} className={inputCls} />
          </label>
          <label className="min-w-48 flex-1 text-sm">
            <span className="mb-1 block">Name</span>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${inputCls} w-full`}
            />
          </label>
          <button type="submit" disabled={busy || !day || !name.trim()} className={btn}>
            {editing ? "Save name" : "Add"}
          </button>
        </div>
      </form>
      <Message ok={ok} error={error} />
    </div>
  );
}
