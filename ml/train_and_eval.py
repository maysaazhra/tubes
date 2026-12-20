"""
Pipeline Pelatihan & Evaluasi Model Machine Learning
Prediksi Kebutuhan Porsi Makan Bergizi Gratis (MBG)
"""

import json
import os
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error, root_mean_squared_error
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


FEATURE_COLS = ["jumlah_siswa_terdaftar", "hari", "status_kalender", "jenjang"]
TARGET_COL = "porsi_aktual_dibutuhkan"


def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    """Menghitung metrik evaluasi MAPE (%), MAE, dan RMSE."""
    mape = float(mean_absolute_percentage_error(y_true, y_pred) * 100.0)
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(root_mean_squared_error(y_true, y_pred))
    return {
        "mape_pct": round(mape, 2),
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
    }


def aggregate_feature_importance(pipeline: Pipeline, cat_cols: list[str], num_cols: list[str]) -> list[dict]:
    """Mengagregasi feature importance dari OneHotEncoder kembali ke fitur asal."""
    model = pipeline.named_steps["regressor"]
    preprocessor = pipeline.named_steps["preprocessor"]

    if hasattr(model, "feature_importances_"):
        importances = model.feature_importances_
    elif hasattr(model, "coef_"):
        importances = np.abs(model.coef_)
    else:
        return []

    ohe = preprocessor.named_transformers_["cat"]
    cat_feature_names = ohe.get_feature_names_out(cat_cols)
    all_names = list(num_cols) + list(cat_feature_names)

    grouped = {col: 0.0 for col in num_cols + cat_cols}
    for name, imp in zip(all_names, importances):
        matched = False
        for col in num_cols:
            if name == col:
                grouped[col] += float(imp)
                matched = True
                break
        if not matched:
            for col in cat_cols:
                if name.startswith(f"{col}_"):
                    grouped[col] += float(imp)
                    break

    total = sum(grouped.values()) or 1.0
    label_map = {
        "jumlah_siswa_terdaftar": "Jumlah Siswa Terdaftar",
        "status_kalender": "Status Kalender Sekolah",
        "hari": "Hari dalam Minggu",
        "jenjang": "Jenjang Sekolah",
    }
    result = [
        {"fitur": label_map.get(k, k), "kode": k, "importance_pct": round((v / total) * 100, 2)}
        for k, v in grouped.items()
    ]
    result.sort(key=lambda x: x["importance_pct"], reverse=True)
    return result


def train_and_evaluate(
    data_path: str,
    model_dir: str,
) -> dict:
    """Melatih model ML, membandingkan dengan Baseline, dan menyimpan artefak evaluasi."""
    df = pd.read_csv(data_path)
    df = df.sort_values(["tanggal", "id_sekolah"]).reset_index(drop=True)

    # Split kronologis: 75% tanggal awal untuk training, 25% tanggal akhir untuk testing
    unique_dates = sorted(df["tanggal"].unique())
    split_idx = int(len(unique_dates) * 0.75)
    train_dates = set(unique_dates[:split_idx])

    train_df = df[df["tanggal"].isin(train_dates)].copy()
    test_df = df[~df["tanggal"].isin(train_dates)].copy()

    X_train = train_df[FEATURE_COLS]
    y_train = train_df[TARGET_COL].to_numpy()
    X_test = test_df[FEATURE_COLS]
    y_test = test_df[TARGET_COL].to_numpy()

    num_cols = ["jumlah_siswa_terdaftar"]
    cat_cols = ["hari", "status_kalender", "jenjang"]

    candidates = {
        "Linear Regression": LinearRegression(),
        "Random Forest": RandomForestRegressor(n_estimators=150, max_depth=10, random_state=42),
        "Gradient Boosting": GradientBoostingRegressor(
            n_estimators=150, learning_rate=0.06, max_depth=3, random_state=42
        ),
    }

    results = []
    # Baseline: prediksi = jumlah siswa terdaftar
    baseline_pred = test_df["jumlah_siswa_terdaftar"].to_numpy()
    baseline_metrics = compute_metrics(y_test, baseline_pred)
    results.append({"model": "Baseline (Siswa Terdaftar)", **baseline_metrics})

    trained_pipelines = {}
    for name, reg in candidates.items():
        preprocessor = ColumnTransformer(
            transformers=[
                ("num", "passthrough", num_cols),
                ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
            ]
        )
        pipe = Pipeline([("preprocessor", preprocessor), ("regressor", reg)])
        pipe.fit(X_train, y_train)
        preds = np.round(pipe.predict(X_test)).astype(int)
        preds = np.minimum(preds, test_df["jumlah_siswa_terdaftar"].to_numpy())
        metrics = compute_metrics(y_test, preds)
        results.append({"model": name, **metrics})
        trained_pipelines[name] = (pipe, preds)

    # Pilih model ML terbaik berdasarkan MAPE terendah
    ml_only = [r for r in results if not r["model"].startswith("Baseline")]
    best_entry = min(ml_only, key=lambda x: x["mape_pct"])
    best_name = best_entry["model"]
    best_pipe, best_test_preds = trained_pipelines[best_name]

    # Simpan model terbaik
    os.makedirs(model_dir, exist_ok=True)
    model_path = os.path.join(model_dir, "best_model.joblib")
    joblib.dump(best_pipe, model_path)

    # Feature importance
    feat_imp = aggregate_feature_importance(best_pipe, cat_cols, num_cols)

    # Prediksi pada seluruh dataset untuk dashboard & analisis dampak
    all_preds = np.round(best_pipe.predict(df[FEATURE_COLS])).astype(int)
    all_preds = np.minimum(all_preds, df["jumlah_siswa_terdaftar"].to_numpy())

    test_records = test_df[["tanggal", "hari", "nama_sekolah", "status_kalender", "jumlah_siswa_terdaftar", TARGET_COL]].copy()
    test_records["prediksi_ml"] = best_test_preds
    test_records = test_records.rename(columns={TARGET_COL: "aktual"})

    eval_payload = {
        "best_model": best_name,
        "train_rows": int(len(train_df)),
        "test_rows": int(len(test_df)),
        "metrics_comparison": results,
        "feature_importance": feat_imp,
        "test_predictions": test_records.to_dict(orient="records"),
    }

    eval_path = os.path.join(model_dir, "eval_metrics.json")
    with open(eval_path, "w", encoding="utf-8") as f:
        json.dump(eval_payload, f, ensure_ascii=False, indent=2)

    # Simpan juga dataset dengan kolom prediksi_ml untuk kemudahan analisis di dashboard
    df_with_pred = df.copy()
    df_with_pred["prediksi_ml"] = all_preds
    df_with_pred.to_csv(os.path.join(model_dir, "dataset_with_predictions.csv"), index=False)

    return eval_payload


if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.dirname(__file__))
    data_csv = os.path.join(base_dir, "data", "mbg_simulasi_kehadiran.csv")
    models_dir = os.path.join(base_dir, "models")
    summary = train_and_evaluate(data_csv, models_dir)
    print(f"Model terbaik: {summary['best_model']}")
    for row in summary["metrics_comparison"]:
        print(f" - {row['model']}: MAPE={row['mape_pct']}%, MAE={row['mae']}, RMSE={row['rmse']}")
