"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, History, QrCode, ScanLine, Wallet } from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState("ホーム");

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
        <p className="mt-3 text-xs text-white/75">ログインすると残高が表示されます</p>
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
