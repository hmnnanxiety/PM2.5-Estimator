export default function Home() {
  return (
    <section className="py-section">
      <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-primary sm:text-7xl">
        Hourly PM2.5 estimates
      </h1>
      <p className="mt-6 max-w-xl text-lg text-text-secondary">
        Aeris estimates fine particle concentrations from weather conditions and recent PM2.5 readings.
        Compare the model with recorded hourly observations from 2014.
      </p>
    </section>
  );
}
