import React from "react";

export const Footer: React.FC = () => {
  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-slate-950/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="space-y-1.5">
          <p className="font-bold text-sm text-slate-800 dark:text-slate-200">
            SIOMPRENG Data Analytics & AI Solutions
          </p>
          <p>Kelompok 6 • Program Studi S1 Sains Data, Telkom University Purwokerto</p>
          <p>Prototipe Akademik Manajemen Proyek — Sistem Prediksi Kebutuhan Porsi MBG</p>
        </div>
        <div className="md:text-right space-y-1.5">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            Cakupan: Pendukung Keputusan Pengelola SPPG (Data Simulasi)
          </p>
          <p>
            Prediksi ML digunakan sebagai bahan pertimbangan operasional, bukan keputusan otomatis penuh.
          </p>
          <p>© 2026 SIOMPRENG Kelompok 6. Seluruh hak cipta dilindungi.</p>
        </div>
      </div>
    </footer>
  );
};
