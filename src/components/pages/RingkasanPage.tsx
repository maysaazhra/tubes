"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  FileSpreadsheet,
  School,
  Trash2,
  Check,
} from "lucide-react";
import type { AttendanceRecord, SavedDatasetEntry } from "../../types/mbg";
import { computeOperationalSummary, exportRekapExcel, formatNum, formatRp } from "../../utils/mbgHelpers";
import type { TabKey } from "../Navbar";

interface RingkasanPageProps {
  records: AttendanceRecord[];
  savedDatasets: SavedDatasetEntry[];
  activeDatasetId: string;
  onActivateDataset: (id: string) => void;
  onDeleteDataset: (id: string) => void;
  onNavigate: (tab: TabKey) => void;
  onOpenModal: () => void;
  bestModelName: string;
  bestMape: number;
}

export const RingkasanPage: React.FC<RingkasanPageProps> = ({
  records,
  savedDatasets,
  activeDatasetId,
  onActivateDataset,
  onDeleteDataset,
  onNavigate,
  onOpenModal,
  bestModelName,
  bestMape,
}) => {
  const summary = computeOperationalSummary(records, 12000, 1.5);

  // Top 5 sekolah dengan selisih porsi terbesar (Baseline - ML)
  const schoolMap = new Map<string, { nama: string; siswa: number; ml: number; count: number }>();
  for (const r of records) {
    const cur = schoolMap.get(r.nama_sekolah);
    if (cur) {
      cur.siswa += r.jumlah_siswa_terdaftar;
      cur.ml += r.prediksi_ml;
      cur.count += 1;
    } else {
      schoolMap.set(r.nama_sekolah, {
        nama: r.nama_sekolah,
        siswa: r.jumlah_siswa_terdaftar,
        ml: r.prediksi_ml,
        count: 1,
      });
    }
  }
  const topSchools = Array.from(schoolMap.values())
    .map((s) => ({
      nama: s.nama,
      avgSelisih: Math.round((s.siswa - s.ml) / s.count),
      efisiensiPct: Math.round(((s.siswa - s.ml) / s.siswa) * 1000) / 10,
    }))
    .sort((a, b) => b.avgSelisih - a.avgSelisih)
    .slice(0, 5);

  // Distribusi pola kehadiran berdasarkan kalender sekolah
  const calMap = new Map<string, { sumPct: number; count: number }>();
  for (const r of records) {
    const cur = calMap.get(r.status_kalender);
    if (cur) {
      cur.sumPct += r.tingkat_kehadiran_pct;
      cur.count += 1;
    } else {
      calMap.set(r.status_kalender, { sumPct: r.tingkat_kehadiran_pct, count: 1 });
    }
  }
  const calDist = Array.from(calMap.entries()).map(([status, v]) => ({
    status,
    avgPct: Math.round((v.sumPct / v.count) * 10) / 10,
    count: v.count,
  }));

  const highFluctuationDays = summary.daily.filter((d) => d.ml / d.baseline < 0.88).length;

  return (
    <div className="space-y-8">
      {/* 1. Banner Peringatan Amber */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
          <span>
            <strong>Prototipe Akademik – Data Simulasi:</strong> Terdeteksi{" "}
            <strong>{highFluctuationDays} hari operasional</strong> dengan fluktuasi kehadiran signifikan (&lt;88%). Gunakan prediksi ML sebagai bahan pertimbangan SPPG.
          </span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-300 font-semibold text-xs shrink-0 self-start sm:self-center">
          Simulasi Bersih
        </span>
      </div>

      {/* 2. Hero Section dengan Radial Glow */}
      <section className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-6 sm:p-10 shadow-sm">
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30">
            SIOMPRENG Data Analytics & AI Solutions • Kelompok 6
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-slate-50 leading-tight">
            Sistem Prediksi Kebutuhan Porsi Makan Bergizi Gratis (MBG)
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Membantu Pengelola SPPG memperkirakan kebutuhan porsi harian berbasis Machine Learning ({bestModelName}) untuk menekan pemborosan biaya hingga Rp5–10 juta/minggu dan menjaga kekurangan porsi ≤ 10%.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => onNavigate("prediksi")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
            >
              Mulai Prediksi Porsi
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate("analisis")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-sm border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
            >
              Lihat Dashboard Analisis
            </button>
          </div>
        </div>
      </section>

      {/* 3. Stepper 3 Tahap */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { step: "1", title: "Siapkan Data Simulasi", desc: "Data historis kehadiran sekolah bersih (CSV/Excel)" },
          { step: "2", title: "Prediksi & Evaluasi ML", desc: "Perbandingan Baseline vs Linear Regression vs Tree ML" },
          { step: "3", title: "Keputusan Akhir SPPG", desc: "Human-in-the-Loop: Pengelola SPPG menetapkan porsi final" },
        ].map((item) => (
          <div
            key={item.step}
            className="flex items-start gap-3.5 p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800"
          >
            <div className="w-8 h-8 rounded-full bg-cyan-500/15 text-cyan-500 font-black text-sm flex items-center justify-center shrink-0 border border-cyan-500/30">
              {item.step}
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{item.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* 4. Status Dataset Aktif + Riwayat Dataset Tersimpan */}
      <section className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Status Dataset Aktif & Riwayat Tersimpan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kelola dataset simulasi bawaan atau dataset CSV/Excel yang Anda unggah (tersimpan lokal di browser).
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">Nama File</th>
                <th className="py-2.5 px-3">Jumlah Sekolah</th>
                <th className="py-2.5 px-3">Record Hari</th>
                <th className="py-2.5 px-3">Waktu Upload</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {savedDatasets.map((ds) => {
                const isActive = ds.id === activeDatasetId;
                return (
                  <tr key={ds.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">{ds.nama_file}</td>
                    <td className="py-2.5 px-3">{ds.jumlah_sekolah} sekolah</td>
                    <td className="py-2.5 px-3">{ds.record_hari} baris</td>
                    <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{ds.waktu_upload}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          isActive
                            ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {isActive ? "Aktif" : "Tersimpan"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                      {!isActive && (
                        <button
                          onClick={() => onActivateDataset(ds.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-500 hover:bg-cyan-500/25 text-xs font-semibold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Pakai
                        </button>
                      )}
                      {ds.id !== "default-simulasi" && (
                        <button
                          onClick={() => onDeleteDataset(ds.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 text-xs font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Hapus
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. 4 Kartu KPI + Horizontal Stacked Progress Bar */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Estimasi Porsi
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/15 text-cyan-500">
                Rekomendasi Harian ML
              </span>
            </div>
            <div className="text-3xl font-black text-slate-900 dark:text-slate-50 mt-2">
              {formatNum(summary.latest.ml)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Baseline: {formatNum(summary.latest.baseline)} siswa ({summary.latest.hari})
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Kejadian Kekurangan Porsi
            </span>
            <div className="text-3xl font-black text-rose-500 mt-2">
              {summary.shortageRatePct.toFixed(1).replace(".", ",")}%
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Target operasional: ≤ 10% hari ({summary.shortageDays}/{summary.nDays} hari)
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Estimasi Penghematan Mingguan
            </span>
            <div className="text-3xl font-black text-emerald-500 mt-2">
              {formatRp(summary.weeklySavingsRp)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Target: Rp5–10 jt/minggu/SPPG
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Akurasi Model Terbaik (MAPE)
            </span>
            <div className="text-3xl font-black text-cyan-400 mt-2">
              {bestMape.toString().replace(".", ",")}%
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {bestModelName} (Target ≤ 10%)
            </p>
          </div>
        </div>

        {/* Horizontal Stacked Progress Bar */}
        <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between text-xs font-semibold">
            <span className="text-slate-700 dark:text-slate-200">
              Proporsi Hari Operasional ({summary.nDays} Hari)
            </span>
            <div className="flex items-center gap-4">
              <span className="text-emerald-500">Optimal: {summary.optimalPct.toFixed(1)}%</span>
              <span className="text-amber-500">Kelebihan Porsi: {summary.wastePct.toFixed(1)}%</span>
              <span className="text-rose-500">Kekurangan Porsi: {summary.shortageRatePct.toFixed(1)}%</span>
            </div>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
            <div style={{ width: `${summary.optimalPct}%` }} className="bg-emerald-500 h-full" />
            <div style={{ width: `${summary.wastePct}%` }} className="bg-amber-500 h-full" />
            <div style={{ width: `${summary.shortageRatePct}%` }} className="bg-rose-500 h-full" />
          </div>
        </div>
      </section>

      {/* 6. Grid 2 Kolom: Top 5 Sekolah & Distribusi Kalender */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Top 5 Sekolah Prioritas Penyesuaian Porsi
          </h3>
          <div className="space-y-3">
            {topSchools.map((s) => (
              <div key={s.nama} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-800 dark:text-slate-200">{s.nama}</span>
                  <span className="text-cyan-500 font-semibold">
                    Hemat ~{s.avgSelisih} porsi/hari ({s.efisiensiPct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, s.efisiensiPct * 8)}%` }}
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Distribusi Pola Kehadiran Berdasarkan Kalender Sekolah
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {calDist.map((c) => (
              <div
                key={c.status}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800"
              >
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{c.status}</div>
                <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                  {c.avgPct.toString().replace(".", ",")}%
                </div>
                <div className="text-[11px] text-cyan-500 mt-0.5">{c.count} record simulasi</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. 5 Kartu Akses Cepat */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Akses Cepat
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <button
            onClick={() => onNavigate("analisis")}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer"
          >
            <BarChart3 className="w-5 h-5 text-cyan-500 mb-2" />
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100">Dashboard Grafik</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Visualisasi & tren ML</div>
          </button>

          <button
            onClick={() => onNavigate("prediksi")}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer"
          >
            <Calculator className="w-5 h-5 text-cyan-400 mb-2" />
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100">Prediksi Harian</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Kalkulator & SPPG</div>
          </button>

          <button
            onClick={onOpenModal}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 text-left transition-all cursor-pointer"
          >
            <BookOpen className="w-5 h-5 text-purple-500 mb-2" />
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100">Kamus & Asumsi</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Metrik & batasan</div>
          </button>

          <button
            onClick={() => onNavigate("analisis")}
            className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-left transition-all cursor-pointer"
          >
            <School className="w-5 h-5 text-emerald-500 mb-2" />
            <div className="font-bold text-sm text-slate-900 dark:text-slate-100">Rekap per Sekolah</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Monitoring efisiensi</div>
          </button>

          <button
            onClick={() => exportRekapExcel(records)}
            className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-left transition-all cursor-pointer col-span-2 sm:col-span-1"
          >
            <FileSpreadsheet className="w-5 h-5 text-emerald-500 mb-2" />
            <div className="font-bold text-sm text-emerald-600 dark:text-emerald-400">Ekspor Rekap Excel</div>
            <div className="text-xs text-emerald-600/80 dark:text-emerald-300/80 mt-0.5">Unduh .xlsx siap pakai</div>
          </button>
        </div>
      </section>
    </div>
  );
};
