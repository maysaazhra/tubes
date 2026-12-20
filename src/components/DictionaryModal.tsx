import React from "react";
import { X, BookOpen, Database, Gauge, ShieldAlert } from "lucide-react";

interface DictionaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DictionaryModal: React.FC<DictionaryModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/15 text-purple-500">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Kamus Metrik & Asumsi Data Simulasi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dokumentasi teknis prototipe akademik SIOMPRENG • Kelompok 6
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {/* 1. Asumsi Dataset */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 font-bold text-base text-slate-900 dark:text-slate-100">
              <Database className="w-4 h-4 text-cyan-400" />
              1. Asumsi Pembuatan Dataset Simulasi
            </h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Cakupan SPPG:</strong> 1 unit SPPG melayani 6 sekolah binaan (2 SD, 2 SMP, 1 SMA, 1 SMK) dengan total 3.900 siswa terdaftar selama 16 minggu operasional (Senin–Jumat, 480 baris data).
              </li>
              <li>
                <strong>Kualitas Data:</strong> 0 <em>missing values</em>, 0 duplikat, dan 0 anomali (jumlah hadir selalu ≤ siswa terdaftar).
              </li>
              <li>
                <strong>Pola Hari dalam Minggu:</strong> Selasa–Rabu memiliki tingkat kehadiran tertinggi, sedangkan Jumat cenderung turun ~2,5%.
              </li>
              <li>
                <strong>Pola Kalender Sekolah:</strong> <em>Hari Belajar Efektif</em> (normal 85%–98%), <em>Pra-Libur / Hari Kejepit</em> (turun ~9%), <em>Acara Sekolah</em> (turun ~5%), dan <em>Musim Ujian</em> (naik ~2%).
              </li>
            </ul>
          </section>

          {/* 2. Kamus Metrik */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 font-bold text-base text-slate-900 dark:text-slate-100">
              <Gauge className="w-4 h-4 text-emerald-400" />
              2. Kamus Metrik Evaluasi & Indikator Operasional
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-cyan-500">MAPE (Mean Absolute Percentage Error)</div>
                <p className="text-xs mt-1">Rata-rata persentase kesalahan prediksi terhadap aktual. Target proyek: <strong>≤ 10%</strong>.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-cyan-500">MAE & RMSE</div>
                <p className="text-xs mt-1">Rata-rata selisih absolut (MAE) dan akar kuadrat rata-rata error (RMSE) dalam satuan <strong>porsi</strong>.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-emerald-500">Waste (Porsi Berlebih)</div>
                <p className="text-xs mt-1">Porsi yang diproduksi melebihi kehadiran aktual. Target hemat: <strong>Rp5–10 jt/minggu/SPPG</strong>.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-rose-500">Shortage (Kekurangan Porsi)</div>
                <p className="text-xs mt-1">Hari operasional ketika estimasi porsi lebih kecil dari kehadiran aktual. Target: <strong>≤ 10% hari</strong>.</p>
              </div>
            </div>
          </section>

          {/* 3. Batasan */}
          <section className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
            <h3 className="flex items-center gap-2 font-bold text-amber-600 dark:text-amber-400">
              <ShieldAlert className="w-4 h-4" />
              3. Penegasan Batasan Prototipe Akademik (Out of Scope)
            </h3>
            <p className="text-xs">
              Aplikasi ini <strong>tidak</strong> mencakup form absensi/login sekolah, manajemen rute distribusi, pengadaan bahan/menu/gizi, integrasi API Dapodik, maupun keputusan otomatis penuh. Hasil prediksi ML bersifat <strong>rekomendasi pendukung keputusan</strong> bagi Pengelola SPPG.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
