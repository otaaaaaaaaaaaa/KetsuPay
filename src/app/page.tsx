"use client";

import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, History, QrCode, ScanLine, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import AuthControls from "./auth-controls";

type HomeUser = {
  id: string;
  displayName: string;
};

export default function Home() {
  const [activeTab, setActiveTab] = useState("ホーム");
  const [user, setUser] = useState<HomeUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("login_error");
    if (error) {
      setAuthError("ログインを完了できませんでした。設定を確認して、もう一度お試しください。");
      window.history.replaceState({}, "", window.location.pathname);
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      setAuthReady(true);
      return;
    }

    const supabase = createClient();

    const loadUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const metadata = data.user.user_metadata ?? {};
        const displayName = String(metadata.display_name ?? metadata.name ?? metadata.full_name ?? "LINEユーザー");
        setUser({ id: data.user.id, displayName });
      } else {
        setUser(null);
      }
      setAuthReady(true);
    };

    void loadUser();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const metadata = session.user.user_metadata ?? {};
        const displayName = String(metadata.display_name ?? metadata.name ?? metadata.full_name ?? "LINEユーザー");
        setUser({ id: session.user.id, displayName });
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-[#fff8f7] pb-24">
      <header className="flex items-center justify-between px-6 pb-5 pt-8">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#e34b55]">QR POINT SERVICE</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-[#292323]">ケツペイ</h1>
        </div>
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e34b55] text-white">
          <Wallet size={22} />
        </div>
      </header>

      <section className="mx-5 rounded-3xl bg-[#e34b55] p-6 text-white shadow-lg shadow-rose-200/60">
        <p className="text-sm font-medium text-white/80">利用可能残高</p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-5xl font-black tabular-nums">---</span>
          <span className="text-lg font-bold">ケツ</span>
        </div>
        <p className="mt-3 text-xs text-white/75">
          {user ? "残高表示機能は次の実装で接続します" : "LINEログインするとアカウントを利用できます"}
        </p>
      </section>

      <section className="mx-5 mt-5 rounded-2xl border border-rose-100 bg-white p-5">
        {!supabaseConfigured ? (
          <p className="text-center text-sm text-gray-500">Supabaseの公開URLと公開キーを設定するとログインできます。</p>
        ) : !authReady ? (
          <p className="text-center text-sm text-gray-400">ログイン状態を確認中...</p>
        ) : (
          <AuthControls signedIn={Boolean(user)} displayName={user?.displayName} />
        )}
        {authError && <p role="alert" className="mt-3 text-center text-xs text-red-600">{authError}</p>}
      </section>

      <section className="mt-7 grid grid-cols-2 gap-3 px-5">
        <Action icon={<ScanLine size={23} />} title="スキャン" subtitle="支払い・送金・ケツ叩き" />
        <Action icon={<QrCode size={23} />} title="マイQR" subtitle="受け取り用QRを表示" />
        <Action icon={<ArrowUpRight size={23} />} title="送金" subtitle="相手にケツを送る" />
        <Action icon={<ArrowDownLeft size={23} />} title="ケツ叩き" subtitle="確認して1ケツを移動" />
      </section>

      <section className="mx-5 mt-8 rounded-2xl border border-rose-100 bg-white p-5">
        <div className="flex items-center gap-2">
          <History size={18} className="text-[#e34b55]" />
          <h2 className="font-bold">最近の取引</h2>
        </div>
        <p className="mt-4 text-center text-sm text-gray-400">取引履歴はまだありません</p>
      </section>

      <nav className="fixed bottom-0 left-1/2 flex w-full max-w-md -translate-x-1/2 justify-around border-t border-rose-100 bg-white/95 px-4 py-3 backdrop-blur">
        {["ホーム", "履歴", "設定"].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`rounded-xl px-5 py-2 text-sm font-semibold ${activeTab === tab ? "bg-rose-50 text-[#e34b55]" : "text-gray-400"}`}>
            {tab}
          </button>
        ))}
      </nav>
    </main>
  );
}

function Action({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <button className="flex min-h-28 flex-col items-start rounded-2xl border border-rose-100 bg-white p-4 text-left shadow-sm transition active:scale-[0.98]">
      <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-[#e34b55]">{icon}</span>
      <span className="font-bold">{title}</span>
      <span className="mt-1 text-[11px] text-gray-400">{subtitle}</span>
    </button>
  );
}
