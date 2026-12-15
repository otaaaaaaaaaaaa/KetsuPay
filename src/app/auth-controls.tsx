"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Provider } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export default function AuthControls({ signedIn, displayName }: { signedIn: boolean; displayName?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function signIn() {
    setBusy(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "custom:line" as Provider,
        options: {
          redirectTo: new URL("/auth/callback", window.location.origin).toString(),
        },
      });

      if (error) throw error;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "ログインを開始できませんでした。");
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "ログアウトできませんでした。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {signedIn ? (
        <>
          <p className="text-sm font-semibold text-[#292323]">{displayName || "LINEユーザー"} としてログイン中</p>
          <button onClick={signOut} disabled={busy} className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-[#e34b55] disabled:opacity-50">
            {busy ? "処理中..." : "ログアウト"}
          </button>
        </>
      ) : (
        <button onClick={signIn} disabled={busy} className="w-full rounded-2xl bg-[#06c755] px-5 py-4 font-bold text-white shadow-sm disabled:opacity-50">
          {busy ? "LINEに接続中..." : "LINEでログイン"}
        </button>
      )}
      {errorMessage && <p role="alert" className="max-w-xs text-center text-xs text-red-600">{errorMessage}</p>}
    </div>
  );
}
