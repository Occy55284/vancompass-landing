"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();
  async function signOut() {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }
  return (
    <button
      onClick={signOut}
      aria-label="Sign out"
      className="flex h-11 items-center gap-1 rounded-md px-3 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
    >
      <LogOut size={18} aria-hidden />
      <span className="hidden sm:inline">Sign out</span>
    </button>
  );
}
