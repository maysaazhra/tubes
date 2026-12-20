"use client";

import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Utensils,
  Users,
  PiggyBank,
  AlertTriangle,
  ArrowRight,
  Info,
} from "lucide-react";
import { useMbg } from "../context/MbgContext";
import { computeOperationalSummary, formatNum, formatRp } from "../utils/mbgHelpers";

export default function RingkasanHomePage() {
  const { activeDataset } = useMbg();
  const records = activeDataset.records;
  const summary = computeOperationalSummary(records, 12000, 1.5);

  const avgAttendancePct =
    summary.daily.reduce((acc, d) => acc + (d.ml / (d.baseline || 1)) * 100, 0) /
    (summary.daily.length || 1);

  // Sekolah dengan fluktuasi kehadiran paling besar hari ini (tanggal terakhir)
  const latestDate = summary.latest.tanggal;
  const latestSchools = records
    .filter((r) => r.tanggal === latestDate)
    .map((r) => ({
      nama: r.nama_sekolah,
      jenjang: r.jenjang,
      siswa: r.jumlah_siswa_terdaftar,
      hadirPct: r.tingkat_kehadiran_pct,
      selisih: r.jumlah_siswa_terdaftar - r.prediksi_ml,
    }))
    .sort((a, b) => b.selisih - a.selisih);

  return (
    <div className="space-y-6">
      {/* Kartu Sapaan Ringkas + Banner Tipis Status Simulasi */}
      <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] bg-[#15803D]/10 px-3 py-1 rounded-full">
            <Info className="w-3.5 h-3.5" />
            Selamat Datang, Pengelola SPPG
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Perencanaan Porsi Makan Bergizi Gratis (MBG)
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Pantau estimasi kebutuhan porsi harian berbasis Machine Learning untuk mencegah pemborosan biaya dan menekan risiko kekurangan porsi.
          </p>
        </div>
        <Link
          href="/prediksi"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white font-semibold text-sm shadow-sm transition-all shrink-0 self-start md:self-center"
        >
          Hitung Prediksi Hari Ini
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Banner Tipis Status Simulasi */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-[#EA580C] font-medium">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          <strong>Status Data:</strong> Menggunakan dataset simulasi bersih ({records.length} baris, 6 sekolah) — hasil prediksi bersifat bahan pertimbangan pengelola SPPG.
        </span>
      </div>

      {/* 4 Kartu KPI Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Estimasi Porsi Hari Ini</span>
            <div className="p-2 rounded-xl bg-[#15803D]/10 text-[#15803D]">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
            {formatNum(summary.latest.ml)} porsi
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Baseline: {formatNum(summary.latest.baseline)} siswa ({summary.latest.hari})
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Rata-rata Kehadiran Prediksi</span>
            <div className="p-2 rounded-xl bg-[#0284C7]/10 text-[#0284C7]">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
            {avgAttendancePct.toFixed(1).replace(".", ",")}%
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dari {summary.nDays} hari operasional simulasi
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Potensi Penghematan Mingguan</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-[#16A34A]">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#15803D] mt-3">
            {formatRp(summary.weeklySavingsRp)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Target: Rp5–10 jt / minggu / SPPG</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Kejadian Kekurangan Porsi</span>
            <div className="p-2 rounded-xl bg-red-50 text-[#DC2626]">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#DC2626] mt-3">
            {summary.shortageRatePct.toFixed(1).replace(".", ",")}%
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Target operasional: ≤ 10% ({summary.shortageDays}/{summary.nDays} hari)
          </p>
        </div>
      </div>

      {/* Grafik Tren Utama + Daftar Sekolah Fluktuasi Terbesar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Tren Porsi Harian: Baseline vs Aktual vs Prediksi ML
            </h3>
            <p className="text-xs text-slate-500">
              Perbandingan kebutuhan porsi harian seluruh sekolah binaan SPPG
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.daily} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
                <XAxis dataKey="tanggal" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} domain={["auto", "auto"]} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="baseline"
                  name="Baseline (Siswa Terdaftar)"
                  stroke="#0284C7"
                  strokeDasharray="5 5"
                  fill="none"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="aktual"
                  name="Kehadiran Aktual (Simulasi)"
                  stroke="#EA580C"
                  fill="none"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="ml"
                  name="Prediksi ML (+Buffer)"
                  stroke="#15803D"
                  fill="url(#colorMl)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Fluktuasi Sekolah Hari Ini
            </h3>
            <p className="text-xs text-slate-500">
              Tanggal {latestDate} • Selisih porsi vs Baseline
            </p>
          </div>
          <div className="space-y-3">
            {latestSchools.map((s) => (
              <div
                key={s.nama}
                className="p-3 rounded-xl bg-[#F8FAF8] border border-[#E2E8E4] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 truncate">{s.nama}</div>
                  <div className="text-[11px] text-slate-500">
                    {s.jenjang} • Hadir {s.hadirPct}%
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#15803D]/10 text-[#15803D] shrink-0">
                  -{s.selisih} porsi
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
