import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { siteConfig } from "@/site.config";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-screen">
        <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
            <Link href="/" className="font-semibold tracking-tight">
              <span className="text-[var(--accent)]">◆</span> {siteConfig.name}
            </Link>
            <nav className="text-sm text-[var(--muted)]">
              <Link href="/#projects" className="hover:text-[var(--fg)]">Projects</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="mt-20 border-t border-[var(--line)] py-8 text-center text-sm text-[var(--muted)]">
          {siteConfig.name}. Every code block is the real file from the project repo.
        </footer>
      </body>
    </html>
  );
}
