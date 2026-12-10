import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import "./globals.css";

const geistSans = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: { default: "Aeris | PM2.5 Estimator", template: "%s | Aeris" },
  description: "Estimate hourly PM2.5 and compare model estimates with recorded observations.",
};

const navigation = [
  { label: "Overview", href: "/" },
  { label: "Estimator", href: "/estimator" },
  { label: "Analytics", href: "/analytics" },
  { label: "Methodology", href: "/methodology" },
] as const;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="site-header">
          <nav className="shell shell-nav" aria-label="Main navigation">
            <Link className="wordmark" href="/" aria-label="Aeris home">aeris.</Link>
            <ul className="nav-links">
              {navigation.map(({ label, href }) => (
                <li key={href}><Link href={href}>{label}</Link></li>
              ))}
            </ul>
            <Link className="estimation-link" href="/estimator">Run estimation</Link>
          </nav>
        </header>
        <main className="shell flex-1" id="main-content">{children}</main>
        <footer className="site-footer">
          <div className="shell footer-content">
            <div>
              <p>PM2.5 Estimator by hmnnanxiety</p>
              <p>The model uses historical observations and recent PM2.5 readings. Estimates can be negative.</p>
            </div>
            <a href="https://github.com/hmnnanxiety/PM2.5-Estimator">GitHub repository</a>
            <span className="metric">v1.0.0</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
