"""
Generator Dataset Simulasi Kehadiran Siswa untuk Program MBG (Makan Bergizi Gratis)
Pengembang: SIOMPRENG Data Analytics & AI Solutions (Kelompok 6, Telkom University Purwokerto)

Dataset ini bersifat simulasi (dummy) yang realistis dan bersih:
- 0 missing values
- 0 duplikat
- 0 anomali (tingkat kehadiran berada pada rentang logis, porsi aktual <= siswa terdaftar)
"""

import os
from datetime import date, timedelta
import numpy as np
import pandas as pd


SEKOLAH_LIST = [
    {"id_sekolah": "SCH-01", "nama_sekolah": "SDN 1 Purwokerto Wetan", "jenjang": "SD", "jumlah_siswa_terdaftar": 420},
    {"id_sekolah": "SCH-02", "nama_sekolah": "SDN 2 Bancarkembar", "jenjang": "SD", "jumlah_siswa_terdaftar": 380},
    {"id_sekolah": "SCH-03", "nama_sekolah": "SMPN 1 Purwokerto", "jenjang": "SMP", "jumlah_siswa_terdaftar": 760},
    {"id_sekolah": "SCH-04", "nama_sekolah": "SMPN 3 Purwokerto", "jenjang": "SMP", "jumlah_siswa_terdaftar": 640},
    {"id_sekolah": "SCH-05", "nama_sekolah": "SMAN 2 Purwokerto", "jenjang": "SMA", "jumlah_siswa_terdaftar": 890},
    {"id_sekolah": "SCH-06", "nama_sekolah": "SMKN 1 Purwokerto", "jenjang": "SMK", "jumlah_siswa_terdaftar": 810},
]

HARI_MAP = {
    0: "Senin",
    1: "Selasa",
    2: "Rabu",
    3: "Kamis",
    4: "Jumat",
}

STATUS_KALENDER_EFEK = {
    "Hari Belajar Efektif": 0.00,
    "Pra-Libur / Hari Kejepit": -0.09,
    "Musim Ujian": 0.02,
    "Acara Sekolah": -0.05,
}

HARI_EFEK = {
    "Senin": 0.005,
    "Selasa": 0.010,
    "Rabu": 0.008,
    "Kamis": 0.002,
    "Jumat": -0.025,
}


def generate_simulated_dataset(
    output_path: str | None = None,
    seed: int = 42,
    n_weeks: int = 16,
) -> pd.DataFrame:
    """Menghasilkan dataset simulasi harian untuk 6 sekolah binaan SPPG."""
    rng = np.random.default_rng(seed)

    start_date = date(2026, 1, 5)  # Senin
    rows = []

    for week in range(n_weeks):
        for day_idx in range(5):  # Senin - Jumat
            current_date = start_date + timedelta(days=week * 7 + day_idx)
            hari = HARI_MAP[day_idx]

            # Tentukan status kalender sekolah yang realistis
            if week in (5, 11) and day_idx in (0, 1, 2, 3, 4):
                status_kalender = "Musim Ujian"
            elif (week == 3 and day_idx == 4) or (week == 8 and day_idx == 4) or (week == 14 and day_idx == 3):
                status_kalender = "Pra-Libur / Hari Kejepit"
            elif (week == 2 and day_idx == 2) or (week == 10 and day_idx == 4):
                status_kalender = "Acara Sekolah"
            else:
                status_kalender = "Hari Belajar Efektif"

            for sekolah in SEKOLAH_LIST:
                base_rate = 0.935
                if sekolah["jenjang"] in ("SMA", "SMK"):
                    base_rate -= 0.012
                elif sekolah["jenjang"] == "SD":
                    base_rate += 0.008

                efek_hari = HARI_EFEK[hari]
                efek_kalender = STATUS_KALENDER_EFEK[status_kalender]
                noise = rng.normal(0.0, 0.014)

                tingkat_kehadiran = np.clip(base_rate + efek_hari + efek_kalender + noise, 0.75, 0.985)
                siswa_terdaftar = sekolah["jumlah_siswa_terdaftar"]
                kehadiran_aktual = int(round(siswa_terdaftar * tingkat_kehadiran))
                kehadiran_aktual = min(kehadiran_aktual, siswa_terdaftar)
                tingkat_kehadiran_pct = round((kehadiran_aktual / siswa_terdaftar) * 100, 2)

                rows.append(
                    {
                        "tanggal": current_date.isoformat(),
                        "hari": hari,
                        "id_sekolah": sekolah["id_sekolah"],
                        "nama_sekolah": sekolah["nama_sekolah"],
                        "jenjang": sekolah["jenjang"],
                        "status_kalender": status_kalender,
                        "jumlah_siswa_terdaftar": siswa_terdaftar,
                        "kehadiran_aktual": kehadiran_aktual,
                        "tingkat_kehadiran_pct": tingkat_kehadiran_pct,
                        "porsi_aktual_dibutuhkan": kehadiran_aktual,
                    }
                )

    df = pd.DataFrame(rows)

    # Validasi kebersihan data
    assert df.isna().sum().sum() == 0, "Ditemukan missing values!"
    assert df.duplicated().sum() == 0, "Ditemukan data duplikat!"
    assert (df["kehadiran_aktual"] <= df["jumlah_siswa_terdaftar"]).all(), "Anomali kehadiran melebihi siswa terdaftar!"

    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        df.to_csv(output_path, index=False)

    return df


if __name__ == "__main__":
    default_out = os.path.join(os.path.dirname(__file__), "mbg_simulasi_kehadiran.csv")
    dataframe = generate_simulated_dataset(output_path=default_out)
    print(f"Dataset simulasi berhasil dibuat: {default_out}")
    print(f"Total baris: {len(dataframe)} | Sekolah: {dataframe['nama_sekolah'].nunique()} | Rentang: {dataframe['tanggal'].min()} s.d. {dataframe['tanggal'].max()}")
