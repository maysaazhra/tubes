import * as XLSX from "xlsx";
import type { AttendanceRecord } from "../types/mbg";

export const formatRp = (val: number): string =>
  "Rp" + Math.round(val).toLocaleString("id-ID");

export const formatNum = (val: number): string =>
  Math.round(val).toLocaleString("id-ID");

export const applyBuffer = (pred: number, maxStudents: number, bufferPct = 1.5): number =>
  Math.min(Math.ceil(pred * (1 + bufferPct / 100)), maxStudents);

export function computeOperationalSummary(
  records: AttendanceRecord[],
  hargaPerPorsi = 12000,
  bufferPct = 1.5
) {
  const byDate = new Map<
    string,
    { tanggal: string; hari: string; baseline: number; aktual: number; ml: number }
  >();

  for (const r of records) {
    const mlBuf = applyBuffer(r.prediksi_ml, r.jumlah_siswa_terdaftar, bufferPct);
    const cur = byDate.get(r.tanggal);
    if (cur) {
      cur.baseline += r.jumlah_siswa_terdaftar;
      cur.aktual += r.kehadiran_aktual;
      cur.ml += mlBuf;
    } else {
      byDate.set(r.tanggal, {
        tanggal: r.tanggal,
        hari: r.hari,
        baseline: r.jumlah_siswa_terdaftar,
        aktual: r.kehadiran_aktual,
        ml: mlBuf,
      });
    }
  }

  const daily = Array.from(byDate.values()).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const nDays = daily.length || 1;

  let optimalDays = 0;
  let wasteDays = 0;
  let shortageDays = 0;
  let totalWasteBase = 0;
  let totalWasteMl = 0;
  let totalShortageBase = 0;
  let totalShortageMl = 0;

  for (const d of daily) {
    const diff = d.ml - d.aktual;
    if (diff < 0) {
      shortageDays++;
      totalShortageMl += Math.abs(diff);
    } else if (diff > d.aktual * 0.03) {
      wasteDays++;
    } else {
      optimalDays++;
    }
    totalWasteBase += Math.max(0, d.baseline - d.aktual);
    totalWasteMl += Math.max(0, d.ml - d.aktual);
    totalShortageBase += Math.max(0, d.aktual - d.baseline);
  }

  const latest = daily[daily.length - 1] ?? {
    tanggal: "-",
    hari: "-",
    baseline: 0,
    aktual: 0,
    ml: 0,
  };

  const weeklySavingsRp = ((totalWasteBase - totalWasteMl) / nDays) * 5 * hargaPerPorsi;
  const shortageRatePct = (shortageDays / nDays) * 100;

  return {
    daily,
    nDays,
    latest,
    optimalDays,
    wasteDays,
    shortageDays,
    optimalPct: (optimalDays / nDays) * 100,
    wastePct: (wasteDays / nDays) * 100,
    shortageRatePct,
    totalWasteBase,
    totalWasteMl,
    totalShortageBase,
    totalShortageMl,
    weeklySavingsRp,
  };
}

export function exportRekapExcel(records: AttendanceRecord[], filename = "Rekap_Prediksi_MBG_SPPG.xlsx") {
  const rows = records.map((r) => {
    const mlBuf = applyBuffer(r.prediksi_ml, r.jumlah_siswa_terdaftar, 1.5);
    return {
      Tanggal: r.tanggal,
      Hari: r.hari,
      "ID Sekolah": r.id_sekolah,
      "Nama Sekolah": r.nama_sekolah,
      Jenjang: r.jenjang,
      "Status Kalender": r.status_kalender,
      "Siswa Terdaftar (Baseline)": r.jumlah_siswa_terdaftar,
      "Kehadiran Aktual (Simulasi)": r.kehadiran_aktual,
      "Tingkat Kehadiran (%)": r.tingkat_kehadiran_pct,
      "Estimasi Porsi ML (+Buffer)": mlBuf,
      "Selisih vs Baseline": r.jumlah_siswa_terdaftar - mlBuf,
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rekap MBG SPPG");
  XLSX.writeFile(wb, filename);
}
