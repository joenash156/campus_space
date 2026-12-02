import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import Link from "next/link";
import { Toaster } from "sonner";
import "./globals.css";

const overpass = Overpass({
  variable: "--font-overpass",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "CampusSpace: find a free study room",
  description: "Find your space. Focus on what matters. Live, student-reported study room availability across campus.",
};

export const viewport: Viewport = {
  themeColor: "#edf0eb",
};

function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5 rounded-[var(--radius-control)]" aria-label="CampusSpace home">
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-[6px] bg-sign text-[15px] font-extrabold leading-none text-white"
      >
        C
      </span>
      <span className="text-[17px] font-extrabold tracking-[-0.01em]">CampusSpace</span>
    </Link>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${overpass.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded bg-sign px-3 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Skip to content
        </a>
        <header className="border-b border-line">
          <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6">
            <Logo />
            <p className="hidden text-sm text-ink-soft sm:block">Find your space. Focus on what matters.</p>
          </div>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-1 px-4 py-6 text-sm text-ink-soft sm:flex-row sm:justify-between sm:px-6">
            <p>Room statuses come from student reports and count as current for 15 minutes.</p>
            <p>CampusSpace, built for exam season.</p>
          </div>
        </footer>
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: {
              fontFamily: "var(--font-sans)",
              borderRadius: "var(--radius-control)",
              border: "1px solid var(--color-line)",
              background: "var(--color-placard)",
              color: "var(--color-ink)",
            },
          }}
        />
      </body>
    </html>
  );
}
