"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import mbgData from "../data/mbg_data.json";
import type {
  AttendanceRecord,
  PredictionHistoryItem,
  SavedDatasetEntry,
} from "../types/mbg";

const DEFAULT_DATASET: SavedDatasetEntry = {
  id: "default-simulasi",
  nama_file: mbgData.metadata.nama_file,
  jumlah_sekolah: mbgData.metadata.jumlah_sekolah,
  record_hari: mbgData.metadata.total_record,
  waktu_upload: "Bawaan Sistem (Simulasi)",
  status: "Aktif",
  records: mbgData.dataset as AttendanceRecord[],
};

interface MbgContextValue {
  isDark: boolean;
  toggleTheme: () => void;
  isModalOpen: boolean;
  setIsModalOpen: (v: boolean) => void;
  savedDatasets: SavedDatasetEntry[];
  activeDatasetId: string;
  setActiveDatasetId: (id: string) => void;
  activeDataset: SavedDatasetEntry;
  deleteDataset: (id: string) => void;
  uploadFile: (file: File) => Promise<void>;
  predictionHistory: PredictionHistoryItem[];
  addPredictionHistory: (item: PredictionHistoryItem) => void;
}

const MbgContext = createContext<MbgContextValue | null>(null);

export const MbgProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [savedDatasets, setSavedDatasets] = useState<SavedDatasetEntry[]>([DEFAULT_DATASET]);
  const [activeDatasetId, setActiveDatasetId] = useState<string>("default-simulasi");
  const [predictionHistory, setPredictionHistory] = useState<PredictionHistoryItem[]>([]);

  useEffect(() => {
    try {
      const rawDs = localStorage.getItem("mbg_saved_datasets");
      if (rawDs) {
        const parsed = JSON.parse(rawDs) as SavedDatasetEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) setSavedDatasets(parsed);
      }
      const rawHist = localStorage.getItem("mbg_prediction_history");
      if (rawHist) {
        setPredictionHistory(JSON.parse(rawHist) as PredictionHistoryItem[]);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem("mbg_saved_datasets", JSON.stringify(savedDatasets));
    } catch {
      // ignore
    }
  }, [savedDatasets]);

  useEffect(() => {
    try {
      localStorage.setItem("mbg_prediction_history", JSON.stringify(predictionHistory));
    } catch {
      // ignore
    }
  }, [predictionHistory]);

  const activeDataset =
    savedDatasets.find((d) => d.id === activeDatasetId) ?? savedDatasets[0] ?? DEFAULT_DATASET;

  const uploadFile = async (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    let rows: Record<string, unknown>[] = [];

    if (ext === "csv") {
      const text = await file.text();
      const parsed = Papa.parse<Record<string, unknown>>(text, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
      });
      rows = parsed.data;
    } else if (ext === "xlsx" || ext === "xls") {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
    }

    const mapped: AttendanceRecord[] = rows
      .filter((r) => r.nama_sekolah && r.jumlah_siswa_terdaftar)
      .map((r, idx) => {
        const siswa = Number(r.jumlah_siswa_terdaftar) || 400;
        const hadir = Number(r.kehadiran_aktual) || Math.round(siswa * 0.92);
        const pred = Number(r.prediksi_ml) || hadir;
        return {
          tanggal: String(r.tanggal ?? `2026-01-${String((idx % 28) + 1).padStart(2, "0")}`),
          hari: String(r.hari ?? "Senin"),
          id_sekolah: String(r.id_sekolah ?? `SCH-${idx + 1}`),
          nama_sekolah: String(r.nama_sekolah),
          jenjang: String(r.jenjang ?? "SMP"),
          status_kalender: String(r.status_kalender ?? "Hari Belajar Efektif"),
          jumlah_siswa_terdaftar: siswa,
          kehadiran_aktual: hadir,
          tingkat_kehadiran_pct:
            Number(r.tingkat_kehadiran_pct) || Math.round((hadir / siswa) * 1000) / 10,
          prediksi_ml: pred,
        };
      });

    if (mapped.length === 0) {
      alert("Format file tidak sesuai. Pastikan terdapat kolom nama_sekolah dan jumlah_siswa_terdaftar.");
      return;
    }

    const newEntry: SavedDatasetEntry = {
      id: `upload-${Date.now()}`,
      nama_file: file.name,
      jumlah_sekolah: new Set(mapped.map((m) => m.nama_sekolah)).size,
      record_hari: mapped.length,
      waktu_upload: new Date().toLocaleString("id-ID"),
      status: "Aktif",
      records: mapped,
    };

    setSavedDatasets((prev) => [newEntry, ...prev]);
    setActiveDatasetId(newEntry.id);
  };

  const deleteDataset = (id: string) => {
    setSavedDatasets((prev) => prev.filter((d) => d.id !== id));
    if (activeDatasetId === id) setActiveDatasetId("default-simulasi");
  };

  return (
    <MbgContext.Provider
      value={{
        isDark,
        toggleTheme: () => setIsDark((d) => !d),
        isModalOpen,
        setIsModalOpen,
        savedDatasets,
        activeDatasetId,
        setActiveDatasetId,
        activeDataset,
        deleteDataset,
        uploadFile,
        predictionHistory,
        addPredictionHistory: (item) => setPredictionHistory((prev) => [item, ...prev]),
      }}
    >
      {children}
    </MbgContext.Provider>
  );
};

export const useMbg = () => {
  const ctx = useContext(MbgContext);
  if (!ctx) throw new Error("useMbg must be used inside MbgProvider");
  return ctx;
};
