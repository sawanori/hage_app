"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function AppHeader({ email }: { email: string | null }) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    // Server Component側のセッション状態も作り直す必要があるためrefreshする。
    router.refresh();
    router.replace("/login");
  }

  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
        padding: "1rem 1.5rem",
        borderBottom: "1px solid #e5e5e5",
      }}
    >
      <strong>Hair Progress Tracker</strong>
      <span style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        {email !== null && (
          <span style={{ fontSize: "0.875rem", opacity: 0.8 }}>{email}</span>
        )}
        <button type="button" onClick={handleSignOut} disabled={isSigningOut}>
          {isSigningOut ? "ログアウト中..." : "ログアウト"}
        </button>
      </span>
    </header>
  );
}
