"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import { Filter, FileSpreadsheet, AlertCircle } from "lucide-react";
import type {
  AttendanceRecord,
  DescriptiveStat,
  FeatureImportanceItem,
  ModelMetric,
} from "../../types/mbg";
import { applyBuffer, computeOperationalSummary, exportRekapExcel, formatNum, formatRp } from "../../utils/mbgHelpers";

interface AnalisisPageProps {
  records: AttendanceRecord[];
  metricsComparison: ModelMetric[];
  featureImportance: FeatureImportanceItem[];
  descriptiveStats: DescriptiveStat[];
}

export const AnalisisPage: React.FC<AnalisisPageProps> = ({
  records,
  metricsComparison,
  featureImportance,
  descriptiveStats,
}) => {
  const [selectedSchool, setSelectedSchool] = useState<string>("Seluruh Sekolah");
  const [selectedCalendar, setSelectedCalendar] = useState<string>("Semua Status");
  const [donutDim, setDonutDim] = useState<"ml" | "baseline">("ml");
  const [rankMode, setRankMode] = useState<"selisih" | "importance" | "error">("selisih");

  const schools = useMemo(
    () => ["Seluruh Sekolah", ...Array.from(new Set(records.map((r) => r.nama_sekolah)))],
    [records]
  );
  const calendars = useMemo(
    () => ["Semua Status", ...Array.from(new Set(records.map((r) => r.status_kalender)))],
    [records]
  );

  const filtered = useMemo(
    () =>
      records.filter((r) => {
        const okSchool = selectedSchool === "Seluruh Sekolah" || r.nama_sekolah === selectedSchool;
        const okCal = selectedCalendar === "Semua Status" || r.status_kalender === selectedCalendar;
        return okSchool && okCal;
      }),
    [records, selectedSchool, selectedCalendar]
  );

  const summary = useMemo(() => computeOperationalSummary(filtered, 12000, 1.5), [filtered]);

  // Rekap per sekolah
  const schoolSummary = useMemo(() => {
    const map = new Map<
      string,
      { nama: string; siswa: number; hadir: number; ml: number; count: number }
    >();
    for (const r of filtered) {
      const mlBuf = applyBuffer(r.prediksi_ml, r.jumlah_siswa_terdaftar, 1.5);
      const cur = map.get(r.nama_sekolah);
      if (cur) {
        cur.siswa += r.jumlah_siswa_terdaftar;
        cur.hadir += r.kehadiran_aktual;
        cur.ml += mlBuf;
        cur.count += 1;
      } else {
        map.set(r.nama_sekolah, {
          nama: r.nama_sekolah,
          siswa: r.jumlah_siswa_terdaftar,
          hadir: r.kehadiran_aktual,
          ml: mlBuf,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).map((s) => {
      const avgSiswa = Math.round(s.siswa / s.count);
      const avgHadir = Math.round(s.hadir / s.count);
      const avgMl = Math.round(s.ml / s.count);
      const selisih = avgMl - avgHadir;
      const efisiensi = Math.round(((avgSiswa - avgMl) / avgSiswa) * 1000) / 10;
      return {
        nama: s.nama,
        avgSiswa,
        avgHadir,
        avgMl,
        selisih,
        efisiensi,
        selisihVsBase: avgSiswa - avgMl,
      };
    });
  }, [filtered]);

  const avgEfisiensi =
    schoolSummary.reduce((acc, s) => acc + s.efisiensi, 0) / (schoolSummary.length || 1);

  // Priority chips: top 4 sekolah dengan selisih vs baseline terbesar
  const priorityChips = [...schoolSummary]
    .sort((a, b) => b.selisihVsBase - a.selisihVsBase)
    .slice(0, 4);

  // Donut data
  const totalAktual = filtered.reduce((a, r) => a + r.kehadiran_aktual, 0);
  const totalWaste = donutDim === "ml" ? summary.totalWasteMl : summary.totalWasteBase;
  const totalShortage = donutDim === "ml" ? summary.totalShortageMl : summary.totalShortageBase;
  const totalTerpakai = Math.max(0, totalAktual - totalShortage);
  const donutTotal = totalTerpakai + totalWaste + totalShortage;

  const donutData = [
    { name: "Terpakai (Aktual)", value: totalTerpakai, color: "#10B981" },
    { name: "Berlebih (Waste)", value: totalWaste, color: "#F59E0B" },
    { name: "Kekurangan (Shortage)", value: totalShortage, color: "#F43F5E" },
  ];

  // 100% Stacked Comparison: Baseline vs ML
  const baseOptimalPct = 15;
  const baseWastePct = 85;
  const stackedCompData = [
    {
      metode: "Baseline (Siswa Terdaftar)",
      Optimal: baseOptimalPct,
      Berlebih: baseWastePct,
      Kurang: 0,
    },
    {
      metode: "Prediksi Model ML (+Buffer)",
      Optimal: Math.round(summary.optimalPct * 10) / 10,
      Berlebih: Math.round(summary.wastePct * 10) / 10,
      Kurang: Math.round(summary.shortageRatePct * 10) / 10,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Bilah Filter Sekunder Sticky */}
      <div className="sticky top-16 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-white/90 dark:bg-[#020617]/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Filter className="w-4 h-4 text-cyan-500" />
            Filter:
          </div>
          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs sm:text-sm bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
          >
            {schools.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={selectedCalendar}
            onChange={(e) => setSelectedCalendar(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs sm:text-sm bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
          >
            {calendars.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => exportRekapExcel(filtered)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Ekspor Rekap Excel
        </button>
      </div>

      {/* Header + Pill Ringkasan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50">
            Dashboard Analisis & Evaluasi ML
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Menampilkan {filtered.length} record simulasi ({summary.nDays} hari operasional)
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-500">
            Total Porsi: {formatNum(donutTotal)}
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500">
            Optimal: {summary.optimalDays} hari
          </span>
          <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-500">
            Berlebih: {summary.wasteDays} hari
          </span>
          <span className="px-3 py-1 rounded-full bg-rose-500/15 text-rose-500">
            Kurang: {summary.shortageDays} hari
          </span>
        </div>
      </div>

      {/* Kartu Chip Prioritas */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
          Prioritas Penyesuaian:
        </span>
        {priorityChips.map((chip) => {
          const active = selectedSchool === chip.nama;
          return (
            <button
              key={chip.nama}
              onClick={() => setSelectedSchool(active ? "Seluruh Sekolah" : chip.nama)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                active
                  ? "bg-cyan-500 text-white border-cyan-500"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50"
              }`}
            >
              {chip.nama} (Hemat ~{chip.selisihVsBase} porsi/hr)
            </button>
          );
        })}
      </div>

      {/* Bagian 1: Grid 2 Kolom (Donut Chart & Horizontal Bar Chart) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut Chart */}
        <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">
              Komposisi Porsi
            </h2>
            <select
              value={donutDim}
              onChange={(e) => setDonutDim(e.target.value as "ml" | "baseline")}
              className="px-2.5 py-1 rounded-lg text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="ml">Prediksi Model ML (+Buffer)</option>
              <option value="baseline">Baseline (Siswa Terdaftar)</option>
            </select>
          </div>

          <div className="h-64 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatNum(Number(v ?? 0)) + " porsi"} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] uppercase text-slate-400 font-semibold">Total</span>
              <span className="text-lg font-black text-slate-900 dark:text-slate-100">
                {formatNum(donutTotal)}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-300">
            <strong>Insight:</strong> Dengan pendekatan ML, estimasi penghematan mingguan mencapai{" "}
            <strong>{formatRp(summary.weeklySavingsRp)}</strong> dibanding Baseline.
          </div>

          <table className="w-full text-xs">
            <tbody>
              {donutData.map((d) => (
                <tr key={d.name} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-1.5 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                    {d.name}
                  </td>
                  <td className="py-1.5 text-right font-semibold">{formatNum(d.value)} porsi</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Horizontal Bar Chart */}
        <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">
              Diagram Peringkat & Evaluasi
            </h2>
            <select
              value={rankMode}
              onChange={(e) => setRankMode(e.target.value as "selisih" | "importance" | "error")}
              className="px-2.5 py-1 rounded-lg text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="selisih">Penghematan Porsi per Sekolah</option>
              <option value="importance">Pengaruh Fitur (Feature Importance)</option>
              <option value="error">Perbandingan Error Model (MAPE %)</option>
            </select>
          </div>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              {rankMode === "selisih" ? (
                <BarChart data={schoolSummary} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="nama" type="category" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="selisihVsBase" name="Porsi Dihemat/Hari" fill="#06B6D4" radius={[0, 6, 6, 0]} />
                </BarChart>
              ) : rankMode === "importance" ? (
                <BarChart data={featureImportance} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="fitur" type="category" width={140} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => `${v ?? 0}%`} />
                  <Bar dataKey="importance_pct" name="Kontribusi (%)" fill="#10B981" radius={[0, 6, 6, 0]} />
                </BarChart>
              ) : (
                <BarChart data={metricsComparison} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="model" type="category" width={145} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => `${v ?? 0}%`} />
                  <Bar dataKey="mape_pct" name="MAPE (%)" fill="#F59E0B" radius={[0, 6, 6, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bagian 2: 100% Stacked Horizontal Bar Chart */}
      <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">
          Perbandingan Proporsi Hari Operasional: Baseline vs Prediksi Model ML
        </h2>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stackedCompData} layout="vertical" margin={{ left: 30, right: 20 }}>
              <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
              <YAxis dataKey="metode" type="category" width={180} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `${v ?? 0}%`} />
              <Legend />
              <Bar dataKey="Optimal" stackId="a" fill="#10B981" />
              <Bar dataKey="Berlebih" stackId="a" fill="#F59E0B" />
              <Bar dataKey="Kurang" stackId="a" fill="#F43F5E" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bagian 3: Tabel Rekap Monitoring per Sekolah */}
      <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">
          Rekap Monitoring Efisiensi per Sekolah
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-3">Sekolah</th>
                <th className="py-2.5 px-3">Siswa Terdaftar</th>
                <th className="py-2.5 px-3">Rata-rata Hadir</th>
                <th className="py-2.5 px-3">Estimasi Porsi ML</th>
                <th className="py-2.5 px-3">Porsi Berlebih/Kurang</th>
                <th className="py-2.5 px-3">% Efisiensi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {schoolSummary.map((s) => {
                const belowAvg = s.efisiensi < avgEfisiensi;
                return (
                  <tr
                    key={s.nama}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                      belowAvg ? "border-l-4 border-l-rose-500" : ""
                    }`}
                  >
                    <td
                      onClick={() => setSelectedSchool(s.nama)}
                      className="py-2.5 px-3 font-semibold text-cyan-500 hover:underline cursor-pointer"
                    >
                      {s.nama}
                    </td>
                    <td className="py-2.5 px-3">{s.avgSiswa}</td>
                    <td className="py-2.5 px-3">{s.avgHadir}</td>
                    <td className="py-2.5 px-3 font-semibold">{s.avgMl}</td>
                    <td className="py-2.5 px-3">
                      <span className={s.selisih >= 0 ? "text-amber-500" : "text-rose-500"}>
                        {s.selisih >= 0 ? `+${s.selisih} (Berlebih)` : `${s.selisih} (Kurang)`}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 w-40">
                      <div className="flex items-center gap-2">
                        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            style={{ width: `${Math.min(100, s.efisiensi * 8)}%` }}
                            className="h-full bg-emerald-500 rounded-full"
                          />
                        </div>
                        <span className="text-xs font-semibold">{s.efisiensi}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bagian 4: Evaluasi Model ML & Statistik Deskriptif Lengkap */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">
            Perbandingan Performa Model Machine Learning (Data Uji)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 px-3">MAPE (%)</th>
                  <th className="py-2.5 px-3">MAE (Porsi)</th>
                  <th className="py-2.5 px-3">RMSE (Porsi)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {metricsComparison.map((m) => (
                  <tr key={m.model}>
                    <td className="py-2.5 px-3 font-semibold">{m.model}</td>
                    <td className="py-2.5 px-3 text-cyan-500 font-bold">{m.mape_pct}%</td>
                    <td className="py-2.5 px-3">{m.mae}</td>
                    <td className="py-2.5 px-3">{m.rmse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">
            Statistik Deskriptif Lengkap & Deteksi Outlier (Tukey&apos;s Fences)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Variabel</th>
                  <th className="py-2.5 px-3">N</th>
                  <th className="py-2.5 px-3">Mean</th>
                  <th className="py-2.5 px-3">Median (Q2)</th>
                  <th className="py-2.5 px-3">Modus</th>
                  <th className="py-2.5 px-3">Min–Maks (Range)</th>
                  <th className="py-2.5 px-3">Q1–Q3 (IQR)</th>
                  <th className="py-2.5 px-3">Varians</th>
                  <th className="py-2.5 px-3">Std. Dev</th>
                  <th className="py-2.5 px-3">CV (%)</th>
                  <th className="py-2.5 px-3">Outlier Tukey</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {descriptiveStats.map((st) => (
                  <tr key={st.variabel}>
                    <td className="py-2.5 px-3 font-semibold">{st.variabel}</td>
                    <td className="py-2.5 px-3">{st.n}</td>
                    <td className="py-2.5 px-3">{st.mean}</td>
                    <td className="py-2.5 px-3">{st.median}</td>
                    <td className="py-2.5 px-3">{st.modus}</td>
                    <td className="py-2.5 px-3">
                      {st.min}–{st.max} ({st.range})
                    </td>
                    <td className="py-2.5 px-3">
                      {st.q1}–{st.q3} ({st.iqr})
                    </td>
                    <td className="py-2.5 px-3">{st.varians}</td>
                    <td className="py-2.5 px-3">{st.std_dev}</td>
                    <td className="py-2.5 px-3">{st.cv_pct}%</td>
                    <td className="py-2.5 px-3">{st.tukey_outliers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1">
            <AlertCircle className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
            Catatan Tukey&apos;s Fences: Nilai di luar rentang [Q1 − 1,5×IQR, Q3 + 1,5×IQR] ditandai sebagai outlier statistik (umumnya terjadi pada hari Pra-Libur/Kejepit).
          </p>
        </div>
      </div>
    </div>
  );
};
