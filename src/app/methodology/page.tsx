import type { Metadata } from "next";

export const metadata: Metadata = { title: "Methodology" };

export default function Methodology() {
  return (
    <section className="py-section">
      <h1 className="text-5xl font-semibold tracking-tight text-primary">Methodology</h1>
      <p className="mt-6 max-w-xl text-lg text-text-secondary">
        The linear regression model uses weather readings, recent PM2.5, and cyclical features for
        hour and month. Comparisons use recorded observations from 2014 and keep missing hours as gaps.
      </p>
    </section>
  );
}
