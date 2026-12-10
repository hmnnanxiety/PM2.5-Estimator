import type { Metadata } from "next";
import Estimator from "./estimator";

export const metadata: Metadata = { title: "Estimator" };

export default function EstimatorPage() {
  return (
    <div className="py-9 sm:py-14">
      <header className="mb-9 max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight text-primary sm:text-6xl">PM2.5 estimator</h1>
        <p className="mt-3 text-base text-text-secondary sm:text-lg">
          Estimate the concentration for one hour using local weather and recent PM2.5 readings.
        </p>
      </header>
      <Estimator />
    </div>
  );
}
