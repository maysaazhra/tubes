"use client";

import React, { useEffect, useState } from "react";
import { Calculator, CheckCircle2, ShieldCheck, Save } from "lucide-react";
import type { PredictionHistoryItem } from "../../types/mbg";
import { applyBuffer, formatNum, formatRp } from "../../utils/mbgHelpers";

interface SekolahOption {
  id_sekolah: string;
  nama_sekolah: string;
  jenjang: string;
  jumlah_siswa_terdaftar: number;
}

interface PrediksiPageProps {
  sekolahList: SekolahOption[];
  rateLookup: Record<string, number>;
  bestModelName: string;
  history: PredictionHistoryItem[];
  onSaveHistory: (item: PredictionHistoryItem) => void;
}

export const PrediksiPage: React.FC<PrediksiPageProps> = ({
  sekolahList,
  rateLookup,
  bestModelName,
  history,
  onSaveHistory,
}) => {
  const [mode, setMode] = useState<"daftar" | "manual">("daftar");
  const [selectedSchoolName, setSelectedSchoolName] = useState(
    sekolahList[0]?.nama_sekolah ?? "SDN 1 Purwokerto Wetan"
  );
  const [customSchoolName, setCustomSchoolName] = useState("Sekolah Simulasi Kustom");
  const [jenjang, setJenjang] = useState("SD");
  const [jumlahSiswa, setJumlahSiswa] = useState<number>(
    sekolahList[0]?.jumlah_siswa_terdaftar ?? 420
  );
  const [hari, setHari] = useState("Senin");
  const [statusKalender, setStatusKalender] = useState("Hari Belajar Efektif");
  const [hargaPerPorsi, setHargaPerPorsi] = useState<number>(12000);
  const [catatan, setCatatan] = useState("");
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (mode === "daftar") {
      const found = sekolahList.find((s) => s.nama_sekolah === selectedSchoolName);
      if (found) {
        setJumlahSiswa(found.jumlah_siswa_terdaftar);
        setJenjang(found.jenjang);
      }
    }
  }, [mode, selectedSchoolName, sekolahList]);

  const lookupKey = `${hari}|${statusKalender}|${jenjang}`;
  const estRate = rateLookup[lookupKey] ?? 0.92;
  const predRaw = Math.min(Math.round(jumlahSiswa * estRate), jumlahSiswa);
  const predBuffered = applyBuffer(predRaw, jumlahSiswa, 1.5);
  const estAttPct = Math.round((predBuffered / (jumlahSiswa || 1)) * 1000) / 10;
  const porsiHemat = Math.max(0, jumlahSiswa - predBuffered);
  const biayaHemat = porsiHemat * hargaPerPorsi;

  const [keputusanFinal, setKeputusanFinal] = useState<number>(predBuffered);

  useEffect(() => {
    setKeputusanFinal(predBuffered);
  }, [predBuffered]);

  const handleSave = () => {
    onSaveHistory({
      id: Date.now().toString(),
      waktu: new Date().toLocaleString("id-ID"),
      sekolah: mode === "daftar" ? selectedSchoolName : customSchoolName || "Sekolah Kustom",
      hari,
      status_kalender: statusKalender,
      siswa_terdaftar: jumlahSiswa,
      rekomendasi_ml: predBuffered,
      keputusan_final: keputusanFinal,
      catatan: catatan.trim() || "-",
    });
    setCatatan("");
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Kiri: Form Input */}
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Calculator className="w-5 h-5 text-[#15803D]" />
            1. Parameter Input Harian
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setMode("daftar")}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                mode === "daftar"
                  ? "bg-[#15803D]/10 text-[#15803D] border-[#15803D]/30"
                  : "bg-[#F8FAF8] text-slate-500 border-[#E2E8E4]"
              }`}
            >
              Pilih Sekolah Simulasi
            </button>
            <button
              onClick={() => setMode("manual")}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                mode === "manual"
                  ? "bg-[#15803D]/10 text-[#15803D] border-[#15803D]/30"
                  : "bg-[#F8FAF8] text-slate-500 border-[#E2E8E4]"
              }`}
            >
              Input Manual Siswa
            </button>
          </div>

          {mode === "daftar" ? (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Sekolah Binaan SPPG</label>
              <select
                value={selectedSchoolName}
                onChange={(e) => setSelectedSchoolName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4] text-slate-900"
              >
                {sekolahList.map((s) => (
                  <option key={s.id_sekolah} value={s.nama_sekolah}>
                    {s.nama_sekolah} ({s.jenjang} • {s.jumlah_siswa_terdaftar} siswa)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Nama Sekolah</label>
                <input
                  type="text"
                  value={customSchoolName}
                  onChange={(e) => setCustomSchoolName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Jenjang</label>
                <select
                  value={jenjang}
                  onChange={(e) => setJenjang(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
                >
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                  <option value="SMK">SMK</option>
                </select>
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Jumlah Siswa Terdaftar
                </label>
                <input
                  type="number"
                  min={50}
                  max={3000}
                  value={jumlahSiswa}
                  onChange={(e) => setJumlahSiswa(Math.max(50, Number(e.target.value) || 50))}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Hari dalam Seminggu</label>
              <select
                value={hari}
                onChange={(e) => setHari(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
              >
                {["Senin", "Selasa", "Rabu", "Kamis", "Jumat"].map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">
                Status Kalender Sekolah
              </label>
              <select
                value={statusKalender}
                onChange={(e) => setStatusKalender(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
              >
                {[
                  "Hari Belajar Efektif",
                  "Pra-Libur / Hari Kejepit",
                  "Musim Ujian",
                  "Acara Sekolah",
                ].map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              Estimasi Harga per Porsi (Rp)
            </label>
            <input
              type="number"
              step={500}
              min={5000}
              max={30000}
              value={hargaPerPorsi}
              onChange={(e) => setHargaPerPorsi(Math.max(5000, Number(e.target.value) || 12000))}
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
            />
          </div>
        </div>

        {/* Kanan: Output & Keputusan Akhir */}
        <div className="space-y-5">
          <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-base text-slate-900">
                2. Rekomendasi Porsi ML
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#15803D]/10 text-[#15803D]">
                {bestModelName}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E2E8E4]">
                <div className="text-[11px] text-slate-500 uppercase font-semibold">Kehadiran</div>
                <div className="text-2xl font-extrabold text-[#0284C7] mt-1">{estAttPct}%</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#E2E8E4]">
                <div className="text-[11px] text-slate-500 uppercase font-semibold">Rekomendasi</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">
                  {formatNum(predBuffered)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] text-[#15803D] uppercase font-semibold">
                  Hemat vs Baseline
                </div>
                <div className="text-lg font-extrabold text-[#15803D] mt-1">
                  {porsiHemat} porsi
                </div>
                <div className="text-[11px] text-[#16A34A] font-medium">{formatRp(biayaHemat)}</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 font-bold text-base text-slate-900">
              <ShieldCheck className="w-5 h-5 text-[#EA580C]" />
              3. Keputusan Akhir Pengelola SPPG
            </div>
            <p className="text-xs text-slate-500">
              Hasil prediksi ML hanyalah bahan pertimbangan, bukan keputusan otomatis penuh.
            </p>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span>Keputusan Akhir Jumlah Porsi</span>
                <span className="text-[#15803D] text-sm font-extrabold">
                  {formatNum(keputusanFinal)} porsi
                </span>
              </div>
              <input
                type="range"
                min={Math.max(1, Math.round(jumlahSiswa * 0.6))}
                max={jumlahSiswa}
                value={keputusanFinal}
                onChange={(e) => setKeputusanFinal(Number(e.target.value))}
                className="w-full accent-[#15803D] cursor-pointer"
              />
            </div>

            <textarea
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan pertimbangan pengelola SPPG (opsional)..."
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-[#F8FAF8] border border-[#E2E8E4]"
            />

            <button
              onClick={handleSave}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#16A34A] text-white font-semibold text-sm shadow-sm cursor-pointer transition-colors"
            >
              <Save className="w-4 h-4" />
              Simpan ke Riwayat Keputusan
            </button>

            {savedToast && (
              <div className="flex items-center gap-2 text-xs text-[#15803D] font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Keputusan akhir berhasil disimpan ke riwayat!
              </div>
            )}
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="rounded-2xl bg-white border border-[#E2E8E4] p-6 shadow-sm space-y-3">
          <h2 className="font-bold text-base text-slate-900">
            Riwayat Keputusan Pengelola SPPG
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E2E8E4] text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2 px-3">Waktu</th>
                  <th className="py-2 px-3">Sekolah</th>
                  <th className="py-2 px-3">Hari & Kalender</th>
                  <th className="py-2 px-3">Rekomendasi ML</th>
                  <th className="py-2 px-3">Keputusan Final</th>
                  <th className="py-2 px-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 px-3 text-slate-500">{h.waktu}</td>
                    <td className="py-2 px-3 font-semibold">{h.sekolah}</td>
                    <td className="py-2 px-3">
                      {h.hari} • {h.status_kalender}
                    </td>
                    <td className="py-2 px-3">{h.rekomendasi_ml} porsi</td>
                    <td className="py-2 px-3 font-bold text-[#15803D]">
                      {h.keputusan_final} porsi
                    </td>
                    <td className="py-2 px-3 text-slate-500">{h.catatan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
