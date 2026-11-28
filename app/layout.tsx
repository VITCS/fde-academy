import type { Metadata } from "next";
import Link from "next/link";
import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import { course } from "@/content/course";
import { CourseDrawer, SearchPalette } from "@/components/site/Nav";
import { Logo } from "@/components/site/Logo";
import { ThemeToggle, themeScript } from "@/components/site/ThemeToggle";
import { AccountButton } from "@/components/site/Account";
import { ProgressSync } from "@/components/site/ProgressSync";
import { siteConfig } from "@/site.config";
import "./globals.css";

const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const sans = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${mono.variable} ${sans.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] btn">Skip to content</a>
        <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4">
            <CourseDrawer course={course} />
            <Link href="/" className="flex items-center gap-2 font-mono text-[17px] font-extrabold tracking-tight">
              <Logo /> <span>FDE <span className="highlight">Academy</span></span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <SearchPalette course={course} />
              <ThemeToggle />
              {siteConfig.githubOwner ? (
                <a className="icon-btn" href={`https://github.com/${siteConfig.githubOwner}/${siteConfig.siteRepo}`} target="_blank" rel="noreferrer" aria-label="Source on GitHub">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z" /></svg>
                </a>
              ) : null}
              <AccountButton />
            </div>
          </div>
        </header>
        <ProgressSync />
        <div id="main">{children}</div>
        <footer className="mt-24 border-t border-[var(--line)] py-10">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 text-sm text-[var(--muted)]">
            <span className="flex items-center gap-2 font-mono"><Logo size={20} /> {siteConfig.name}</span>
            <span>Every code block is the real file from the project repo. Every number was measured.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
