"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calculator,
  LineChart,
  Database,
  Menu,
  X,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import { MbgProvider, useMbg } from "../context/MbgContext";
import { exportRekapExcel } from "../utils/mbgHelpers";

const NAV_ITEMS = [
  { href: "/", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/prediksi", label: "Prediksi Harian", icon: Calculator },
  { href: "/evaluasi", label: "Evaluasi Model & Dampak", icon: LineChart },
  { href: "/data", label: "Data Simulasi & Asumsi", icon: Database },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Ringkasan Operasional SPPG",
  "/prediksi": "Prediksi & Kalkulator Porsi Harian",
  "/evaluasi": "Evaluasi Model ML & Dampak Biaya",
  "/data": "Dataset Simulasi & Asumsi Data",
};

const ShellInner: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { activeDataset, uploadFile } = useMbg();
  const fileRef = useRef<HTMLInputElement>(null);

  const pageTitle = PAGE_TITLES[pathname] ?? "Dashboard SPPG MBG";

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      uploadFile(f);
      e.target.value = "";
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAF8] text-slate-900">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-[#E2E8E4] px-4 py-6 justify-between">
        <div className="space-y-8">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 px-2">
            <img
              src="/logo-sppg.jpg"
              alt="Logo SPPG Badan Gizi Nasional"
              className="w-10 h-10 rounded-xl object-cover border border-[#E2E8E4] shadow-sm shrink-0"
            />
            <div>
              <div className="font-extrabold text-sm text-slate-900 tracking-tight">
                SPPG MBG
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                SIOMPRENG • Kelompok 6
              </div>
            </div>
          </Link>

          {/* Menu */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? "bg-[#15803D]/10 text-[#15803D] shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-[#15803D]" : "text-slate-400"}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#F4F7F5] border border-[#E2E8E4] text-xs space-y-1">
          <div className="font-bold text-slate-800">SIOMPRENG Analytics</div>
          <div className="text-slate-500 leading-relaxed">
            S1 Sains Data • Telkom University Purwokerto
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80%] bg-white h-full p-5 flex flex-col justify-between shadow-xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img
                    src="/logo-sppg.jpg"
                    alt="Logo SPPG Badan Gizi Nasional"
                    className="w-8 h-8 rounded-lg object-cover border border-[#E2E8E4]"
                  />
                  <span className="font-extrabold text-sm text-[#15803D]">SPPG MBG</span>
                </div>
                <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                        active ? "bg-[#15803D]/10 text-[#15803D]" : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E2E8E4] px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E2E8E4] text-slate-600 hover:bg-slate-100"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {pageTitle}
            </h1>
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-[#EA580C] border border-amber-200 shrink-0">
              Prototipe Akademik • Data Simulasi
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFile}
              className="hidden"
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8E4] bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#15803D]" />
              <span className="hidden sm:inline">Unggah CSV</span>
            </button>
            <button
              onClick={() => exportRekapExcel(activeDataset.records)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#15803D] hover:bg-[#16A34A] text-white shadow-sm transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh Rekap Excel</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <MbgProvider>
    <ShellInner>{children}</ShellInner>
  </MbgProvider>
);
