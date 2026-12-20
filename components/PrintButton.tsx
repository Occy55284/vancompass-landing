"use client";

import { Printer } from "lucide-react";

// Opens the phone/computer print screen, where "Save as PDF" is one of the choices.
// Dark mode is switched off for a moment so the printout is always white.
export default function PrintButton() {
  function print() {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    root.classList.remove("dark");
    const restore = () => {
      if (wasDark) root.classList.add("dark");
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
  }
  return (
    <button
      type="button"
      onClick={print}
      className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10"
    >
      <Printer size={16} aria-hidden /> Print / save as PDF
    </button>
  );
}
