"""
Prototipe Akademik: Sistem Prediksi Kebutuhan Porsi Makan Bergizi Gratis (MBG)
Berbasis Machine Learning Berdasarkan Jumlah Siswa dan Tingkat Kehadiran Sekolah

Pengembang: SIOMPRENG Data Analytics & AI Solutions
(Kelompok 6, Telkom University Purwokerto)
Pengguna Utama: Pengelola SPPG (Satuan Pelayanan Pemenuhan Gizi)
"""

import json
import os
from datetime import datetime
import joblib
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

# ---------------------------------------------------------------------------
# Konfigurasi Halaman & Gaya CSS
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="SPPG MBG — Prediksi Porsi Berbasis ML",
    page_icon="🍱",
    layout="wide",
    initial_sidebar_state="expanded",
)

CUSTOM_CSS = """
<style>
    .stApp {
        background-color: #F8FAFC;
    }
    [data-testid="stSidebar"] {
        background-color: #FFFFFF;
        border-right: 1px solid #E2E8F0;
    }
    .badge-simulasi {
        display: inline-block;
        background-color: #FEF3C7;
        color: #92400E;
        border: 1px solid #F59E0B;
        padding: 4px 12px;
        border-radius: 9999px;
        font-size: 0.78rem;
        font-weight: 600;
        margin-bottom: 8px;
    }
    .kpi-card {
        background-color: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-left: 4px solid #0D9488;
        border-radius: 10px;
        padding: 16px 18px;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    .kpi-card-warn {
        border-left: 4px solid #F59E0B;
    }
    .kpi-title {
        font-size: 0.82rem;
        color: #64748B;
        font-weight: 600;
        margin-bottom: 6px;
    }
    .kpi-value {
        font-size: 1.55rem;
        color: #0F172A;
        font-weight: 700;
        line-height: 1.2;
    }
    .kpi-sub {
        font-size: 0.78rem;
        color: #0D9488;
        margin-top: 6px;
        font-weight: 500;
    }
    .kpi-sub-warn {
        color: #D97706;
    }
    .section-box {
        background-color: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 10px;
        padding: 18px;
        margin-bottom: 16px;
    }
</style>
"""
st.markdown(CUSTOM_CSS, unsafe_allow_html=True)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "data", "mbg_simulasi_kehadiran.csv")
PRED_DATA_PATH = os.path.join(BASE_DIR, "models", "dataset_with_predictions.csv")
MODEL_PATH = os.path.join(BASE_DIR, "models", "best_model.joblib")
EVAL_PATH = os.path.join(BASE_DIR, "models", "eval_metrics.json")


@st.cache_data
def load_data():
    df_raw = pd.read_csv(DATA_PATH)
    df_pred = pd.read_csv(PRED_DATA_PATH)
    with open(EVAL_PATH, "r", encoding="utf-8") as f:
        eval_data = json.load(f)
    return df_raw, df_pred, eval_data


@st.cache_resource
def load_model():
    return joblib.load(MODEL_PATH)


def format_rp(nilai: float) -> str:
    return f"Rp{nilai:,.0f}".replace(",", ".")


df_raw, df_pred, eval_data = load_data()
best_model = load_model()

if "riwayat_simulasi" not in st.session_state:
    st.session_state["riwayat_simulasi"] = []

# ---------------------------------------------------------------------------
# Sidebar Navigasi
# ---------------------------------------------------------------------------
with st.sidebar:
    st.markdown("### 🍱 SPPG MBG Analytics")
    st.markdown('<span class="badge-simulasi">Prototipe Akademik – Data Simulasi</span>', unsafe_allow_html=True)
    st.caption("SIOMPRENG Data Analytics & AI Solutions\nKelompok 6 • Telkom University Purwokerto")
    st.divider()

    menu = st.radio(
        "Navigasi Utama",
        [
            "Dashboard Ringkasan",
            "Prediksi & Kalkulator Porsi",
            "Evaluasi & Perbandingan Model",
            "Analisis Dampak & Biaya",
            "Dataset Simulasi & Asumsi",
        ],
        label_visibility="collapsed",
    )

    st.divider()
    harga_per_porsi = st.number_input(
        "Asumsi Biaya per Porsi (Rp)",
        min_value=5000,
        max_value=30000,
        value=12000,
        step=500,
        help="Digunakan untuk simulasi estimasi penghematan biaya pada Dashboard dan Analisis Dampak.",
    )
    buffer_pct = st.slider(
        "Buffer Keamanan SPPG (%)",
        min_value=0.0,
        max_value=5.0,
        value=1.5,
        step=0.5,
        help="Tambahan porsi pengaman untuk menekan risiko kekurangan porsi (shortage ≤ 10%).",
    )

# Hitung kolom operasional dengan buffer
df_ops = df_pred.copy()
df_ops["prediksi_dengan_buffer"] = np.minimum(
    np.ceil(df_ops["prediksi_ml"] * (1 + buffer_pct / 100.0)).astype(int),
    df_ops["jumlah_siswa_terdaftar"],
)

# Header Global
st.markdown(
    '<span class="badge-simulasi">Prototipe Akademik – Data Simulasi (Bukan Data Riil Sekolah)</span>',
    unsafe_allow_html=True,
)

# ===========================================================================
# HALAMAN 1: DASHBOARD RINGKASAN (OVERVIEW)
# ===========================================================================
if menu == "Dashboard Ringkasan":
    st.title("Dashboard Ringkasan Operasional SPPG")
    st.caption("Pemantauan estimasi kebutuhan porsi harian Makan Bergizi Gratis (MBG) berbasis Machine Learning.")

    harian = (
        df_ops.groupby(["tanggal", "hari", "status_kalender"], as_index=False)
        .agg(
            siswa_terdaftar=("jumlah_siswa_terdaftar", "sum"),
            kehadiran_aktual=("kehadiran_aktual", "sum"),
            prediksi_ml=("prediksi_dengan_buffer", "sum"),
        )
        .sort_values("tanggal")
    )
    harian["tingkat_kehadiran_pred_pct"] = (harian["prediksi_ml"] / harian["siswa_terdaftar"]) * 100
    harian["hemat_porsi_vs_baseline"] = harian["siswa_terdaftar"] - harian["prediksi_ml"]
    harian["shortage_flag"] = harian["prediksi_ml"] < harian["kehadiran_aktual"]

    latest = harian.iloc[-1]
    avg_att_pred = harian["tingkat_kehadiran_pred_pct"].mean()
    avg_weekly_savings = harian["hemat_porsi_vs_baseline"].mean() * 5 * harga_per_porsi
    shortage_rate = (harian["shortage_flag"].mean()) * 100

    c1, c2, c3, c4 = st.columns(4)
    with c1:
        st.markdown(
            f"""
            <div class="kpi-card">
                <div class="kpi-title">Total Estimasi Porsi Hari Ini</div>
                <div class="kpi-value">{latest['prediksi_ml']:,} porsi</div>
                <div class="kpi-sub">Baseline: {latest['siswa_terdaftar']:,} siswa ({latest['hari']})</div>
            </div>
            """.replace(",", "."),
            unsafe_allow_html=True,
        )
    with c2:
        st.markdown(
            f"""
            <div class="kpi-card">
                <div class="kpi-title">Rata-rata Kehadiran Prediksi</div>
                <div class="kpi-value">{avg_att_pred:.1f}%</div>
                <div class="kpi-sub">Dari {len(harian)} hari operasional simulasi</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with c3:
        st.markdown(
            f"""
            <div class="kpi-card">
                <div class="kpi-title">Potensi Penghematan Mingguan</div>
                <div class="kpi-value">{format_rp(avg_weekly_savings)}</div>
                <div class="kpi-sub">Target: Rp5 jt – Rp10 jt / minggu / SPPG</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with c4:
        warn_cls = "kpi-card-warn" if shortage_rate > 10 else ""
        sub_cls = "kpi-sub-warn" if shortage_rate > 10 else ""
        st.markdown(
            f"""
            <div class="kpi-card {warn_cls}">
                <div class="kpi-title">Kejadian Kekurangan Porsi</div>
                <div class="kpi-value">{shortage_rate:.1f}%</div>
                <div class="kpi-sub {sub_cls}">Target operasional: ≤ 10% hari</div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    st.write("")

    # Grafik Tren Perbandingan
    st.subheader("Tren Perbandingan Porsi Harian: Baseline vs Aktual vs Prediksi ML")
    fig_trend = go.Figure()
    fig_trend.add_trace(
        go.Scatter(
            x=harian["tanggal"],
            y=harian["siswa_terdaftar"],
            name="Baseline (Siswa Terdaftar)",
            line=dict(color="#94A3B8", width=2, dash="dash"),
        )
    )
    fig_trend.add_trace(
        go.Scatter(
            x=harian["tanggal"],
            y=harian["kehadiran_aktual"],
            name="Kehadiran Aktual (Simulasi)",
            line=dict(color="#0F766E", width=2.5),
        )
    )
    fig_trend.add_trace(
        go.Scatter(
            x=harian["tanggal"],
            y=harian["prediksi_ml"],
            name="Prediksi Model ML (+Buffer)",
            line=dict(color="#F59E0B", width=2.5),
        )
    )
    fig_trend.update_layout(
        height=390,
        margin=dict(l=20, r=20, t=20, b=20),
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1),
        xaxis_title="Tanggal Operasional",
        yaxis_title="Jumlah Porsi",
        plot_bgcolor="#FFFFFF",
    )
    st.plotly_chart(fig_trend, use_container_width=True)

    # Peringatan / Insight Singkat
    hari_drop = harian[harian["tingkat_kehadiran_pred_pct"] < 88.0]
    if not hari_drop.empty:
        contoh = hari_drop.tail(3)
        daftar_tgl = ", ".join(
            f"{r['tanggal']} ({r['hari']} - {r['status_kalender']}, {r['tingkat_kehadiran_pred_pct']:.1f}%)"
            for _, r in contoh.iterrows()
        )
        st.warning(
            f"**Peringatan Penurunan Kehadiran Signifikan (< 88%):** Terdeteksi {len(hari_drop)} hari "
            f"dengan prediksi kehadiran rendah, antara lain: {daftar_tgl}. "
            "Pengelola SPPG disarankan menyesuaikan porsi agar tidak terjadi pemborosan."
        )
    else:
        st.info("Tidak ada hari dengan penurunan kehadiran ekstrem (< 88%) pada periode simulasi.")


# ===========================================================================
# HALAMAN 2: PREDIKSI & KALKULATOR PORSI HARIAN (KU-01, KU-02, KU-03)
# ===========================================================================
elif menu == "Prediksi & Kalkulator Porsi":
    st.title("Prediksi & Kalkulator Porsi Harian (SPPG)")
    st.caption(
        "Alat bantu estimasi porsi harian. Keputusan akhir tetap berada di tangan Pengelola SPPG (Human-in-the-Loop)."
    )

    col_in, col_out = st.columns([1.05, 1.15], gap="large")

    with col_in:
        st.subheader("1. Parameter Input")
        mode_sekolah = st.radio(
            "Sumber Data Sekolah",
            ["Pilih dari Daftar Sekolah Simulasi", "Input Manual Jumlah Siswa"],
            horizontal=True,
        )

        sekolah_unik = df_raw[["nama_sekolah", "jenjang", "jumlah_siswa_terdaftar"]].drop_duplicates()

        if mode_sekolah == "Pilih dari Daftar Sekolah Simulasi":
            nama_pilihan = st.selectbox("Pilih Sekolah", sekolah_unik["nama_sekolah"].tolist())
            row_s = sekolah_unik[sekolah_unik["nama_sekolah"] == nama_pilihan].iloc[0]
            jumlah_siswa = int(row_s["jumlah_siswa_terdaftar"])
            jenjang = row_s["jenjang"]
            st.info(f"Jenjang: **{jenjang}** | Jumlah Siswa Terdaftar: **{jumlah_siswa} siswa**")
        else:
            nama_pilihan = st.text_input("Nama Sekolah (Opsional)", value="Sekolah Simulasi Kustom")
            jenjang = st.selectbox("Jenjang Sekolah", ["SD", "SMP", "SMA", "SMK"])
            jumlah_siswa = st.number_input("Jumlah Siswa Terdaftar", min_value=50, max_value=2500, value=600, step=10)

        hari_pilihan = st.selectbox("Hari dalam Seminggu", ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"])
        kalender_pilihan = st.selectbox(
            "Status Kalender Sekolah",
            ["Hari Belajar Efektif", "Pra-Libur / Hari Kejepit", "Musim Ujian", "Acara Sekolah"],
        )
        harga_calc = st.number_input(
            "Estimasi Harga per Porsi (Rp)",
            min_value=5000,
            max_value=30000,
            value=harga_per_porsi,
            step=500,
        )

    # Jalankan Prediksi
    input_df = pd.DataFrame(
        [
            {
                "jumlah_siswa_terdaftar": jumlah_siswa,
                "hari": hari_pilihan,
                "status_kalender": kalender_pilihan,
                "jenjang": jenjang,
            }
        ]
    )
    pred_raw = int(round(best_model.predict(input_df)[0]))
    pred_raw = min(pred_raw, jumlah_siswa)
    pred_buffered = min(int(np.ceil(pred_raw * (1 + buffer_pct / 100.0))), jumlah_siswa)
    att_pct = (pred_buffered / jumlah_siswa) * 100
    porsi_dihemat = jumlah_siswa - pred_buffered
    biaya_dihemat = porsi_dihemat * harga_calc

    with col_out:
        st.subheader("2. Hasil Prediksi & Rekomendasi ML")
        m1, m2, m3 = st.columns(3)
        m1.metric("Estimasi Kehadiran", f"{att_pct:.1f}%")
        m2.metric("Rekomendasi Porsi", f"{pred_buffered} porsi")
        m3.metric("Porsi Berlebih Dihindari", f"{porsi_dihemat} porsi", delta=format_rp(biaya_dihemat))

        st.caption(
            f"Prediksi mentah model ({eval_data['best_model']}): **{pred_raw} porsi** | "
            f"Dengan buffer keamanan {buffer_pct:.1f}%: **{pred_buffered} porsi** | "
            f"Baseline (100% siswa): **{jumlah_siswa} porsi**."
        )

        st.divider()
        st.subheader("3. Kontrol Keputusan Pengelola (Human-in-the-Loop)")
        keputusan_final = st.slider(
            "Keputusan Akhir Jumlah Porsi (SPPG)",
            min_value=max(1, int(jumlah_siswa * 0.6)),
            max_value=jumlah_siswa,
            value=pred_buffered,
            step=1,
            help="Geser untuk menyesuaikan jumlah porsi final berdasarkan pertimbangan lapangan pengelola SPPG.",
        )
        catatan = st.text_area(
            "Catatan Pertimbangan Pengelola",
            placeholder="Contoh: Ada kegiatan ekstrakurikuler tambahan atau penyesuaian stok dapur...",
            height=80,
        )

        if st.button("Simpan ke Riwayat Simulasi", type="primary", use_container_width=True):
            st.session_state["riwayat_simulasi"].append(
                {
                    "waktu_simpan": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                    "sekolah": nama_pilihan,
                    "hari": hari_pilihan,
                    "status_kalender": kalender_pilihan,
                    "siswa_terdaftar": jumlah_siswa,
                    "rekomendasi_ml": pred_buffered,
                    "keputusan_final_sppg": keputusan_final,
                    "catatan": catatan if catatan.strip() else "-",
                }
            )
            st.success(f"Keputusan akhir ({keputusan_final} porsi) berhasil disimpan ke riwayat simulasi.")

    if st.session_state["riwayat_simulasi"]:
        st.divider()
        st.subheader("Riwayat Simulasi Keputusan Pengelola SPPG")
        st.dataframe(pd.DataFrame(st.session_state["riwayat_simulasi"]), use_container_width=True)


# ===========================================================================
# HALAMAN 3: EVALUASI & PERBANDINGAN MODEL ML (MD-01, MD-02)
# ===========================================================================
elif menu == "Evaluasi & Perbandingan Model":
    st.title("Evaluasi & Perbandingan Model Machine Learning")
    st.caption(
        f"Evaluasi pada data uji kronologis ({eval_data['test_rows']} baris) setelah pelatihan pada {eval_data['train_rows']} baris."
    )

    metrics_df = pd.DataFrame(eval_data["metrics_comparison"]).rename(
        columns={
            "model": "Model",
            "mape_pct": "MAPE (%)",
            "mae": "MAE (Porsi)",
            "rmse": "RMSE (Porsi)",
        }
    )

    st.subheader("1. Tabel Perbandingan Performa Model")
    st.dataframe(metrics_df, use_container_width=True, hide_index=True)
    st.success(
        f"**Model Terbaik:** `{eval_data['best_model']}` dengan **MAPE {metrics_df.loc[metrics_df['Model'] == eval_data['best_model'], 'MAPE (%)'].values[0]}%** "
        "(memenuhi target ≤ 10%)."
    )

    col_a, col_b = st.columns(2)
    with col_a:
        st.subheader("2. Perbandingan Error (MAPE %)")
        fig_err = px.bar(
            metrics_df,
            x="Model",
            y="MAPE (%)",
            color="Model",
            text="MAPE (%)",
            color_discrete_sequence=["#94A3B8", "#38BDF8", "#34D399", "#0D9488"],
        )
        fig_err.add_hline(y=10.0, line_dash="dash", line_color="#EF4444", annotation_text="Batas Target 10%")
        fig_err.update_layout(showlegend=False, height=360, plot_bgcolor="#FFFFFF")
        st.plotly_chart(fig_err, use_container_width=True)

    with col_b:
        st.subheader("3. Faktor Penentu Kehadiran (Feature Importance)")
        fi_df = pd.DataFrame(eval_data["feature_importance"])
        fig_fi = px.bar(
            fi_df,
            x="importance_pct",
            y="fitur",
            orientation="h",
            text="importance_pct",
            color_discrete_sequence=["#0D9488"],
        )
        fig_fi.update_layout(
            xaxis_title="Kontribusi (%)",
            yaxis_title="",
            yaxis=dict(autorange="reversed"),
            height=360,
            plot_bgcolor="#FFFFFF",
        )
        st.plotly_chart(fig_fi, use_container_width=True)

    st.subheader("4. Actual vs Predicted pada Data Uji")
    test_df = pd.DataFrame(eval_data["test_predictions"])
    fig_avp = px.scatter(
        test_df,
        x="aktual",
        y="prediksi_ml",
        color="status_kalender",
        hover_data=["tanggal", "nama_sekolah", "hari"],
        labels={"aktual": "Porsi Aktual (Simulasi)", "prediksi_ml": f"Prediksi {eval_data['best_model']}"},
    )
    min_val = min(test_df["aktual"].min(), test_df["prediksi_ml"].min())
    max_val = max(test_df["aktual"].max(), test_df["prediksi_ml"].max())
    fig_avp.add_trace(
        go.Scatter(x=[min_val, max_val], y=[min_val, max_val], mode="lines", name="Garis Ideal (y=x)", line=dict(dash="dash", color="#64748B"))
    )
    fig_avp.update_layout(height=380, plot_bgcolor="#FFFFFF")
    st.plotly_chart(fig_avp, use_container_width=True)


# ===========================================================================
# HALAMAN 4: ANALISIS DAMPAK OPERASIONAL & BIAYA (MD-03)
# ===========================================================================
elif menu == "Analisis Dampak & Biaya":
    st.title("Analisis Dampak Operasional & Biaya")
    st.caption("Perbandingan perencanaan porsi berbasis Baseline (Siswa Terdaftar) vs Prediksi Model ML.")

    periode = st.radio("Skala Agregasi Simulasi", ["Mingguan (Rata-rata per Minggu)", "Bulanan (Rata-rata per 4 Minggu)", "Total Keseluruhan (16 Minggu)"], horizontal=True)

    harian = (
        df_ops.groupby(["tanggal", "hari"], as_index=False)
        .agg(
            baseline=("jumlah_siswa_terdaftar", "sum"),
            aktual=("kehadiran_aktual", "sum"),
            ml=("prediksi_dengan_buffer", "sum"),
        )
    )
    harian["waste_baseline"] = np.maximum(0, harian["baseline"] - harian["aktual"])
    harian["waste_ml"] = np.maximum(0, harian["ml"] - harian["aktual"])
    harian["shortage_baseline"] = harian["baseline"] < harian["aktual"]
    harian["shortage_ml"] = harian["ml"] < harian["aktual"]

    n_days = len(harian)
    if periode.startswith("Mingguan"):
        factor = 5.0 / n_days
    elif periode.startswith("Bulanan"):
        factor = 20.0 / n_days
    else:
        factor = 1.0

    waste_base_porsi = harian["waste_baseline"].sum() * factor
    waste_ml_porsi = harian["waste_ml"].sum() * factor
    rugi_base = waste_base_porsi * harga_per_porsi
    rugi_ml = waste_ml_porsi * harga_per_porsi
    hemat_biaya = rugi_base - rugi_ml

    shortage_ml_pct = harian["shortage_ml"].mean() * 100
    shortage_ml_days = int(harian["shortage_ml"].sum())

    c1, c2, c3 = st.columns(3)
    c1.metric("Porsi Berlebih (Baseline)", f"{waste_base_porsi:,.0f} porsi".replace(",", "."), delta=f"-{format_rp(rugi_base)}", delta_color="inverse")
    c2.metric("Porsi Berlebih (Prediksi ML)", f"{waste_ml_porsi:,.0f} porsi".replace(",", "."), delta=f"-{format_rp(rugi_ml)}", delta_color="inverse")
    c3.metric("Estimasi Penghematan Biaya", format_rp(hemat_biaya), delta=f"Shortage ML: {shortage_ml_pct:.1f}% ({shortage_ml_days}/{n_days} hari)")

    # Highlight target mingguan
    weekly_hemat = (harian["waste_baseline"].sum() - harian["waste_ml"].sum()) * (5.0 / n_days) * harga_per_porsi
    if 5_000_000 <= weekly_hemat <= 10_000_000:
        st.success(
            f"**Target Tercapai:** Estimasi penghematan mingguan per SPPG sebesar **{format_rp(weekly_hemat)}** "
            "berada di dalam rentang target **Rp5.000.000 – Rp10.000.000 / minggu / SPPG**."
        )
    else:
        st.info(
            f"Estimasi penghematan mingguan per SPPG saat ini: **{format_rp(weekly_hemat)}** "
            "(target acuan: Rp5.000.000 – Rp10.000.000 / minggu / SPPG)."
        )

    comp_df = pd.DataFrame(
        {
            "Metode Perencanaan": ["Baseline (Siswa Terdaftar)", "Prediksi Model ML (+Buffer)"],
            "Total Porsi Berlebih (Waste)": [round(waste_base_porsi), round(waste_ml_porsi)],
            "Estimasi Kerugian Biaya (Rp)": [round(rugi_base), round(rugi_ml)],
        }
    )
    fig_cost = px.bar(
        comp_df,
        x="Metode Perencanaan",
        y="Estimasi Kerugian Biaya (Rp)",
        color="Metode Perencanaan",
        text="Estimasi Kerugian Biaya (Rp)",
        color_discrete_sequence=["#94A3B8", "#0D9488"],
    )
    fig_cost.update_layout(showlegend=False, height=360, plot_bgcolor="#FFFFFF")
    st.plotly_chart(fig_cost, use_container_width=True)


# ===========================================================================
# HALAMAN 5: DATASET SIMULASI & ASUMSI DATA (DT-01, DT-02)
# ===========================================================================
elif menu == "Dataset Simulasi & Asumsi":
    st.title("Dataset Simulasi & Dokumentasi Asumsi Data")
    st.caption("Transparansi data simulasi yang digunakan untuk pelatihan dan pengujian prototipe.")

    # Status Kualitas Data
    missing_cnt = int(df_raw.isna().sum().sum())
    dup_cnt = int(df_raw.duplicated().sum())
    st.subheader("1. Ringkasan Status Kualitas Data")
    q1, q2, q3, q4 = st.columns(4)
    q1.metric("Total Baris Data", f"{len(df_raw):,}".replace(",", "."))
    q2.metric("Missing Values", f"{missing_cnt}")
    q3.metric("Data Duplikat", f"{dup_cnt}")
    q4.metric("Rentang Tanggal", f"{df_raw['tanggal'].min()} s.d. {df_raw['tanggal'].max()}")

    # Filter & Download
    st.subheader("2. Preview & Filter Dataset")
    f1, f2 = st.columns(2)
    with f1:
        pilih_sekolah = st.multiselect(
            "Filter Sekolah",
            options=sorted(df_raw["nama_sekolah"].unique()),
            default=sorted(df_raw["nama_sekolah"].unique()),
        )
    with f2:
        min_d = pd.to_datetime(df_raw["tanggal"]).min().date()
        max_d = pd.to_datetime(df_raw["tanggal"]).max().date()
        rentang_tgl = st.date_input("Filter Rentang Tanggal", value=(min_d, max_d), min_value=min_d, max_value=max_d)

    df_filtered = df_raw[df_raw["nama_sekolah"].isin(pilih_sekolah)].copy()
    if isinstance(rentang_tgl, tuple) and len(rentang_tgl) == 2:
        t_start, t_end = rentang_tgl
        df_filtered = df_filtered[
            (pd.to_datetime(df_filtered["tanggal"]).dt.date >= t_start)
            & (pd.to_datetime(df_filtered["tanggal"]).dt.date <= t_end)
        ]

    st.dataframe(df_filtered, use_container_width=True, height=340)

    csv_bytes = df_filtered.to_csv(index=False).encode("utf-8")
    st.download_button(
        label="Unduh Dataset Terfilter (CSV)",
        data=csv_bytes,
        file_name="mbg_simulasi_kehadiran_filtered.csv",
        mime="text/csv",
    )

    st.subheader("3. Dokumentasi Asumsi Pembuatan Data Simulasi")
    st.markdown(
        """
        - **Cakupan SPPG:** 1 unit SPPG melayani 6 sekolah (2 SD, 2 SMP, 1 SMA, 1 SMK) dengan total 3.900 siswa terdaftar selama 16 minggu operasional (Senin–Jumat).
        - **Pola Fluktuasi Normal:** Tingkat kehadiran dasar berada pada rentang **85%–98%** dengan variasi acak harian yang realistis.
        - **Efek Hari dalam Minggu:** Hari Selasa–Rabu cenderung memiliki kehadiran tertinggi, sedangkan hari Jumat mengalami sedikit penurunan.
        - **Efek Kalender Sekolah:** Kondisi *Pra-Libur / Hari Kejepit* menurunkan kehadiran sekitar ~9%, *Acara Sekolah* sekitar ~5%, dan *Musim Ujian* meningkatkan kehadiran sekitar ~2%.
        - **Keterbatasan:** Data ini murni simulasi akademik karena data kehadiran riil sekolah bersifat tertutup.
        """
    )
