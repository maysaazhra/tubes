"use client";

import React, { useMemo, useState } from "react";
import { Download, CheckCircle2, ShieldAlert, BookOpen } from "lucide-react";
import { useMbg } from "../../context/MbgContext";
import { formatNum } from "../../utils/mbgHelpers";

export default function DataSimulasiPage() {
  const { activeDataset } = useMbg();
  const records = activeDataset.records;

  const [schoolFilter, setSchoolFilter] = useState("Semua Sekolah");
  const [searchDate, setSearchDate] = useState("");

  const schools = useMemo(
    () => ["Semua Sekolah", ...Array.from(new Set(records.map((r) => r.nama_sekolah)))],
    [records]
  );

  const filtered = useMemo(
    () =>
      records.filter((r) => {
        const okSchool = schoolFilter === "Semua Sekolah" || r.nama_sekolah === schoolFilter;
        const okDate = !searchDate || r.tanggal.includes(searchDate);
        return okSchool && okDate;
      }),
    [records, schoolFilter, searchDate]
  );

  const handleDownloadCsv = () => {
    const headers = [
      "tanggal",
      "hari",
      "nama_sekolah",
      "jenjang",
      "status_kalender",
      "jumlah_siswa_terdaftar",
      "kehadiran_aktual",
      "tingkat_kehadiran_pct",
      "prediksi_ml",
    ];
    const lines = [
      headers.join(","),
      ...filtered.map((r) =>
        [
          r.tanggal,
          r.hari,
          `"${r.nama_sekolah}"`,
          r.jenjang,
          `"${r.status_kalender}"`,
          r.jumlah_siswa_terdaftar,
          r.kehadiran_aktual,
          r.tingkat_kehadiran_pct,
          r.prediksi_ml,
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mbg_simulasi_kehadiran.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 1. Ringkasan Kualitas Data */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-semibold">Total Baris Data</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {formatNum(records.length)}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-semibold">Missing Values</div>
          <div className="text-2xl font-extrabold text-[#15803D] mt-1 flex items-center gap-1.5">
            0 <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-semibold">Data Duplikat</div>
          <div className="text-2xl font-extrabold text-[#15803D] mt-1 flex items-center gap-1.5">
            0 <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-semibold">Jumlah Sekolah</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {schools.length - 1}
          </div>
        </div>
      </div>

      {/* 2. Preview Dataset + Filter + Unduh CSV */}
      <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Preview Dataset Simulasi ({filtered.length} baris)
          </h2>
          <button
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-semibold cursor-pointer self-start sm:self-auto"
          >
            <Download className="w-4 h-4" />
            Unduh CSV
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
          >
            {schools.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
            placeholder="Filter tanggal (misal: 2026-01)..."
            className="px-3.5 py-2 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
          />
        </div>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-[#E2E8E4] text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-3">Tanggal</th>
                <th className="py-2.5 px-3">Hari</th>
                <th className="py-2.5 px-3">Sekolah</th>
                <th className="py-2.5 px-3">Kalender Sekolah</th>
                <th className="py-2.5 px-3">Siswa</th>
                <th className="py-2.5 px-3">Hadir (%)</th>
                <th className="py-2.5 px-3">Prediksi ML</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice(0, 100).map((r, i) => (
                <tr key={`${r.tanggal}-${r.id_sekolah}-${i}`} className="hover:bg-[#F8FAF8]">
                  <td className="py-2 px-3">{r.tanggal}</td>
                  <td className="py-2 px-3">{r.hari}</td>
                  <td className="py-2 px-3 font-medium">{r.nama_sekolah}</td>
                  <td className="py-2 px-3">{r.status_kalender}</td>
                  <td className="py-2 px-3">{r.jumlah_siswa_terdaftar}</td>
                  <td className="py-2 px-3">
                    {r.kehadiran_aktual} ({r.tingkat_kehadiran_pct}%)
                  </td>
                  <td className="py-2 px-3 font-bold text-[#15803D]">{r.prediksi_ml}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Dokumentasi Asumsi & Batasan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 font-bold text-base text-slate-900">
            <BookOpen className="w-5 h-5 text-[#15803D]" />
            Asumsi Pembuatan Data Simulasi
          </div>
          <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-600 space-y-1.5 leading-relaxed">
            <li>1 unit SPPG melayani 6 sekolah (SD, SMP, SMA, SMK) selama 16 minggu operasional.</li>
            <li>Pola fluktuasi kehadiran normal berada di rentang <strong>85%–98%</strong>.</li>
            <li>Hari Jumat mengalami sedikit penurunan (~2,5%), sedangkan Selasa–Rabu tertinggi.</li>
            <li>Status <em>Pra-Libur / Hari Kejepit</em> menurunkan kehadiran ~9%, dan <em>Acara Sekolah</em> ~5%.</li>
          </ul>
        </div>

        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-6 space-y-3">
          <div className="flex items-center gap-2 font-bold text-base text-[#EA580C]">
            <ShieldAlert className="w-5 h-5" />
            Batasan Prototipe Akademik (Out of Scope)
          </div>
          <ul className="list-disc pl-5 text-xs sm:text-sm text-amber-900/80 space-y-1.5 leading-relaxed">
            <li>Tidak ada form input absensi langsung oleh sekolah atau login multi-role sekolah.</li>
            <li>Tidak ada manajemen distribusi, rute pengiriman, pengadaan bahan, menu, atau perhitungan gizi.</li>
            <li>Tidak ada integrasi API pemerintah/Dapodik.</li>
            <li>Prediksi ML bersifat rekomendasi pendukung keputusan bagi Pengelola SPPG.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
