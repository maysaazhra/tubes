import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "../components/AppShell";

export const metadata: Metadata = {
  title: "SPPG MBG • Sistem Prediksi Porsi Makan Bergizi Gratis",
  description:
    "Prototipe Akademik Sistem Prediksi Kebutuhan Porsi Makan Bergizi Gratis (MBG) Berbasis Machine Learning — SIOMPRENG Kelompok 6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased bg-[#F8FAF8] text-slate-900">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
