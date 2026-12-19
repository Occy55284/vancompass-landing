"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Makes a one-time link that Mark can copy or share to someone's phone.
// The secret part is made here in the browser; only its fingerprint (hash) is saved in the database.
async function makeToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const hash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return { token, hash };
}

export default function SetupLink({
  id,
  firstName,
  hasLogin,
  active,
}: {
  id: string;
  firstName: string;
  hasLogin: boolean;
  active: boolean;
}) {
  const [message, setMessage] = useState("");
  const [expires, setExpires] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create() {
    setBusy(true);
    setError("");
    setCopied(false);
    const { token, hash } = await makeToken();
    const { data, error } = await createClient().rpc("admin_create_setup_link", {
      p_employee_id: id,
      p_token_hash: hash,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    const url = `${window.location.origin}/join/${token}`;
    setMessage(
      hasLogin
        ? `Hi ${firstName}, here is your Holiday Planner link to choose a new password: ${url}`
        : `Hi ${firstName}, here is your Holiday Planner link to set up your login: ${url}`,
    );
    setExpires(
      new Date(String(data)).toLocaleDateString("en-GB", { timeZone: "Europe/London", dateStyle: "medium" }),
    );
  }

  async function copy() {
    await navigator.clipboard.writeText(message);
    setCopied(true);
  }

  async function share() {
    try {
      await navigator.share({ text: message });
    } catch {
      /* closed without sharing: fine */
    }
  }

  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500 dark:text-slate-300">
        {hasLogin
          ? `Use this if ${firstName} has forgotten their password. `
          : `${firstName} has no login yet. `}
        You get a link to send by text or WhatsApp. It works once, for 7 days. Making a new link cancels the old one.
      </p>
      {!active ? (
        <p className="text-sm">Restore this account first. Links can only be made for active accounts.</p>
      ) : (
        <button
          type="button"
          onClick={create}
          disabled={busy}
          className="h-11 rounded-lg bg-teal px-5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {message ? "Make a new link" : hasLogin ? "Make a password reset link" : "Make a sign-in link"}
        </button>
      )}
      {message && (
        <div className="space-y-2 rounded-lg border border-teal p-3">
          <p data-testid="setup-message" className="break-all text-sm">{message}</p>
          <p className="text-xs text-slate-500 dark:text-slate-300">
            Expires {expires}. Send it only to {firstName}: anyone with the link can set the password.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copy} className="h-11 rounded-lg border border-teal px-4 text-sm font-semibold text-teal">
              {copied ? "Copied" : "Copy message"}
            </button>
            {canShare && (
              <button type="button" onClick={share} className="h-11 rounded-lg border border-teal px-4 text-sm font-semibold text-teal">
                Share…
              </button>
            )}
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-rose-100 p-3 text-sm text-rose-900 dark:bg-rose-900/40 dark:text-rose-100">
          {error}
        </p>
      )}
    </div>
  );
}
