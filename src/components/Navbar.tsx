"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  UtensilsCrossed,
  Sun,
  Moon,
  Upload,
  BookOpen,
  BarChart3,
  Calculator,
  LayoutDashboard,
} from "lucide-react";
import { useMbg } from "../context/MbgContext";
import mbgData from "../data/mbg_data.json";

export type TabKey = "ringkasan" | "analisis" | "prediksi";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { isDark, toggleTheme, setIsModalOpen, uploadFile } = useMbg();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file);
      e.target.value = "";
    }
  };

  const navBtnClass = (active: boolean) =>
    `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer ${
      active
        ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/40 shadow-sm dark:text-cyan-300"
        : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/80"
    }`;

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/85 dark:bg-[#020617]/85 border-b border-slate-200 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-slate-100">
                SIOMPRENG
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30">
                MBG-ML
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
              Prediksi Porsi MBG • SPPG
            </p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-full border border-slate-200 dark:border-slate-800">
          <Link href="/" className={navBtnClass(pathname === "/")}>
            <LayoutDashboard className="w-4 h-4" />
            Ringkasan
          </Link>
          <Link href="/analisis" className={navBtnClass(pathname === "/analisis")}>
            <BarChart3 className="w-4 h-4" />
            Dashboard Analisis
          </Link>
          <Link href="/prediksi" className={navBtnClass(pathname === "/prediksi")}>
            <Calculator className="w-4 h-4" />
            Prediksi Porsi
          </Link>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            Kamus & Asumsi
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            MAPE {mbgData.metadata.best_mape_pct.toString().replace(".", ",")}%
          </span>

          <button
            onClick={toggleTheme}
            aria-label="Toggle Tema"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-500/20 transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Unggah Data</span>
          </button>
        </div>
      </div>

      <div className="flex md:hidden items-center justify-around border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 bg-white dark:bg-[#020617]">
        <Link href="/" className={navBtnClass(pathname === "/")}>
          Ringkasan
        </Link>
        <Link href="/analisis" className={navBtnClass(pathname === "/analisis")}>
          Analisis
        </Link>
        <Link href="/prediksi" className={navBtnClass(pathname === "/prediksi")}>
          Prediksi
        </Link>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-3 py-1.5 rounded-full text-xs font-medium text-purple-500 dark:text-purple-400"
        >
          Kamus
        </button>
      </div>
    </header>
  );
};
