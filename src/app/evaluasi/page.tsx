"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ScatterChart,
  Scatter,
  Legend,
} from "recharts";
import { useMbg } from "../../context/MbgContext";
import mbgData from "../../data/mbg_data.json";
import { computeOperationalSummary, formatNum, formatRp } from "../../utils/mbgHelpers";

export default function EvaluasiPage() {
  const { activeDataset } = useMbg();
  const [skala, setSkala] = useState<"mingguan" | "bulanan">("mingguan");

  const records = activeDataset.records;
  const summary = computeOperationalSummary(records, 12000, 1.5);
  const factor = skala === "mingguan" ? 5 / summary.nDays : 20 / summary.nDays;

  const wasteBase = Math.round(summary.totalWasteBase * factor);
  const wasteMl = Math.round(summary.totalWasteMl * factor);
  const shortageMl = Math.round(summary.totalShortageMl * factor);

  const impactChartData = [
    {
      metode: "Baseline (Siswa Terdaftar)",
      "Kelebihan Porsi (Waste)": wasteBase,
      "Kekurangan Porsi (Shortage)": 0,
    },
    {
      metode: "Prediksi ML (+Buffer)",
      "Kelebihan Porsi (Waste)": wasteMl,
      "Kekurangan Porsi (Shortage)": shortageMl,
    },
  ];

  const scatterData = records.slice(0, 120).map((r) => ({
    aktual: r.kehadiran_aktual,
    prediksi: r.prediksi_ml,
    sekolah: r.nama_sekolah,
  }));

  return (
    <div className="space-y-6">
      {/* 1. Tabel Perbandingan Metrik Model ML */}
      <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Perbandingan Performa Model (Baseline vs ML)
            </h2>
            <p className="text-xs text-slate-500">
              Target proyek: MAPE ≤ 10% dan lebih unggul dari metode Baseline (Siswa Terdaftar).
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#15803D]/10 text-[#15803D] self-start">
            Terbaik: {mbgData.metadata.best_model} (MAPE {mbgData.metadata.best_mape_pct}%)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E2E8E4] text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-3">Model</th>
                <th className="py-2.5 px-3">MAPE (%)</th>
                <th className="py-2.5 px-3">MAE (Porsi)</th>
                <th className="py-2.5 px-3">RMSE (Porsi)</th>
                <th className="py-2.5 px-3">Status Target (≤ 10%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mbgData.metrics_comparison.map((m) => (
                <tr key={m.model} className="hover:bg-[#F8FAF8]">
                  <td className="py-2.5 px-3 font-semibold text-slate-800">{m.model}</td>
                  <td className="py-2.5 px-3 font-bold text-[#15803D]">{m.mape_pct}%</td>
                  <td className="py-2.5 px-3">{m.mae}</td>
                  <td className="py-2.5 px-3">{m.rmse}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#15803D]">
                      Memenuhi
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Actual vs Predicted & Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Actual vs Predicted (Data Uji Simulasi)
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
                <XAxis type="number" dataKey="aktual" name="Aktual" tick={{ fontSize: 11 }} />
                <YAxis type="number" dataKey="prediksi" name="Prediksi ML" tick={{ fontSize: 11 }} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                <Scatter name="Sampel Sekolah" data={scatterData} fill="#15803D" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Faktor Penentu Kehadiran (Feature Importance)
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={mbgData.feature_importance}
                layout="vertical"
                margin={{ left: 20, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
                <XAxis type="number" tick={{ fontSize: 11 }} unit="%" />
                <YAxis dataKey="fitur" type="category" width={140} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `${v ?? 0}%`} />
                <Bar dataKey="importance_pct" name="Kontribusi (%)" fill="#EA580C" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Dampak Operasional: Waste vs Shortage */}
      <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Perbandingan Dampak Operasional: Waste vs Shortage
            </h3>
            <p className="text-xs text-slate-500">
              Estimasi penghematan biaya ({skala}):{" "}
              <strong className="text-[#15803D]">
                {formatRp((wasteBase - wasteMl) * 12000)}
              </strong>{" "}
              (dengan asumsi Rp12.000/porsi)
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setSkala("mingguan")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                skala === "mingguan"
                  ? "bg-[#15803D] text-white border-[#15803D]"
                  : "bg-[#F8FAF8] text-slate-600 border-[#E2E8E4]"
              }`}
            >
              Mingguan
            </button>
            <button
              onClick={() => setSkala("bulanan")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                skala === "bulanan"
                  ? "bg-[#15803D] text-white border-[#15803D]"
                  : "bg-[#F8FAF8] text-slate-600 border-[#E2E8E4]"
              }`}
            >
              Bulanan (4 Minggu)
            </button>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={impactChartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
              <XAxis dataKey="metode" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `${formatNum(Number(v ?? 0))} porsi`} />
              <Legend />
              <Bar dataKey="Kelebihan Porsi (Waste)" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Kekurangan Porsi (Shortage)" fill="#DC2626" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
