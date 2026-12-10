import type { Metadata } from "next";
import AnalyticsDashboard from "./dashboard";

export const metadata: Metadata = { title: "Analytics" };

export default function Analytics() {
  return (
    <div className="py-9 sm:py-14">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-primary sm:text-6xl">Historical analytics</h1>
        <p className="mt-3 text-text-secondary sm:text-lg">Compare hourly measurements and model estimates from the 2014 Beijing test records (UTC+8).</p>
      </header>
      <AnalyticsDashboard />
    </div>
  );
}
