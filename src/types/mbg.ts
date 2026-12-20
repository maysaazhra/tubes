export interface AttendanceRecord {
  tanggal: string;
  hari: string;
  id_sekolah: string;
  nama_sekolah: string;
  jenjang: string;
  status_kalender: string;
  jumlah_siswa_terdaftar: number;
  kehadiran_aktual: number;
  tingkat_kehadiran_pct: number;
  prediksi_ml: number;
}

export interface ModelMetric {
  model: string;
  mape_pct: number;
  mae: number;
  rmse: number;
}

export interface FeatureImportanceItem {
  fitur: string;
  importance_pct: number;
}

export interface DescriptiveStat {
  variabel: string;
  n: number;
  mean: number;
  median: number;
  modus: number;
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  varians: number;
  std_dev: number;
  cv_pct: number;
  tukey_outliers: number;
  lower_fence: number;
  upper_fence: number;
}

export interface SavedDatasetEntry {
  id: string;
  nama_file: string;
  jumlah_sekolah: number;
  record_hari: number;
  waktu_upload: string;
  status: "Aktif" | "Tersimpan";
  records: AttendanceRecord[];
}

export interface PredictionHistoryItem {
  id: string;
  waktu: string;
  sekolah: string;
  hari: string;
  status_kalender: string;
  siswa_terdaftar: number;
  rekomendasi_ml: number;
  keputusan_final: number;
  catatan: string;
}
