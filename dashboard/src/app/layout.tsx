import type { Metadata } from "next";
import { Bebas_Neue, Inter } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import { BrazilBanner } from "@/components/BrazilBanner";

const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-bebas" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Projeto Ramon Dino · Tracker",
  description: "Dashboard de frequência da academia · Verde e amarelo, suor e gloria.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${bebas.variable} ${inter.variable}`}>
      <body className={`${inter.className} antialiased`}>
        <BrazilBanner />
        <header className="sticky top-3 z-30 mx-auto max-w-6xl px-4 mt-4">
          <div className="rounded-2xl bg-white/85 backdrop-blur shadow-gym border border-brasil-verde/20 px-4 md:px-6 py-3 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <span className="text-2xl">🇧🇷</span>
              <span className="font-display text-2xl md:text-3xl text-brasil-azul leading-none">
                Projeto <span className="shimmer">Ramon Dino</span>
              </span>
            </Link>
            <nav className="hidden md:flex items-center gap-3 text-sm font-bold uppercase tracking-wide text-brasil-azul">
              <Link href="/" className="hover:text-brasil-verde transition">Visão geral</Link>
              <span className="text-zinc-300">•</span>
              <Link href="/#ranking" className="hover:text-brasil-verde transition">Ranking</Link>
              <span className="text-zinc-300">•</span>
              <Link href="/#galera" className="hover:text-brasil-verde transition">Galera</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 md:py-10 space-y-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-12 text-center text-xs text-zinc-500">
          🦍 Dados extraídos do histórico do grupo de WhatsApp · Atualizado dia 28/05/2026
        </footer>
        <BrazilBanner />
      </body>
    </html>
  );
}
