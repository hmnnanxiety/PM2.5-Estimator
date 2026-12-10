import type { Metadata } from "next";
import type { ReactNode } from "react";
import { features } from "../estimator/estimate-data";
import ImportanceChart from "./importance-chart";

export const metadata: Metadata = { title: "Methodology" };

const sections = [
  ["model", "Model Overview"], ["dataset", "Dataset Overview"], ["split", "Chronological Split"],
  ["selection", "Model Selection"], ["features", "Feature Engineering"], ["test", "Final Test Performance (2014)"],
  ["importance", "Feature Importance"], ["deployment", "Deployment Architecture"],
  ["limitations", "Limitations"], ["references", "References"],
] as const;

function Contents() {
  return <nav aria-label="Methodology contents"><ol className="space-y-2">
    {sections.map(([id, title]) => <li key={id}>
      <a className="inline-flex min-h-8 items-center py-1 text-sm text-primary underline-offset-4 hover:underline" href={`#${id}`}>{title}</a>
    </li>)}
  </ol></nav>;
}

function Section({ index, children }: { index: number; children: ReactNode }) {
  const [id, title] = sections[index];
  return <section id={id} className="scroll-mt-6 border-t border-border-strong pt-5" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`} className="mb-3 text-2xl font-semibold tracking-tight text-primary">{title}</h2>
    {children}
  </section>;
}

function ResearchTable({ label, headers, rows, wrap = false }: { label: string; headers: string[]; rows: string[][]; wrap?: boolean }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="mt-4 overflow-x-auto">
      <table className={`w-full text-left text-sm ${wrap ? "min-w-[27rem]" : "min-w-max"}`}>
        <thead className="bg-surface-secondary text-primary"><tr>
          {headers.map((head) => <th key={head} scope="col" className="px-3 py-2">{head}</th>)}
        </tr></thead>
        <tbody>{rows.map(([name, ...values]) => <tr key={name} className="border-b border-border">
          <th scope="row" className="px-3 py-2 font-medium text-foreground">{name}</th>
          {values.map((value, index) => <td key={index} className="px-3 py-2">{value}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  );
}

export default function Methodology() {
  return (
    <article className="mx-auto max-w-[1200px] py-9 sm:py-14">
      <header className="mb-8 sm:mb-11">
        <h1 className="text-4xl font-semibold tracking-tight text-primary sm:text-6xl">Methodology</h1>
        <p className="mt-3 max-w-2xl text-lg text-text-secondary">How Aeris estimates hourly PM2.5, how the model was evaluated, and where its estimates have limits.</p>
      </header>
      <details className="mb-8 border-y border-border-strong py-2 lg:hidden">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-primary">On this page</summary>
        <Contents />
      </details>
      <div className="grid items-start gap-10 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] overflow-y-auto border-t border-border-strong pt-4 lg:block">
          <p className="mb-2 text-sm font-semibold text-primary">On this page</p>
          <Contents />
        </div>
        <div className="min-w-0 space-y-9 leading-relaxed text-text-secondary">
          <Section index={0}>
            <p>Aeris uses a pre-trained scikit-learn Linear Regression model stored in <code className="metric break-all">pm25_model.joblib</code>. It estimates PM2.5 concentration in µg/m³ for one target hour in Beijing from meteorology and measured PM2.5 lags.</p>
          </Section>
          <Section index={1}>
            <p>The UCI Beijing PM2.5 dataset covers 2010–2014. It combines PM2.5 measurements from the U.S. Embassy in Beijing with weather observations from Beijing Capital International Airport. Of <strong className="metric">43,824</strong> raw hourly rows, <strong className="metric">40,338</strong> remained after lag creation and removal of rows with missing values.</p>
          </Section>
          <Section index={2}>
            <p>The split followed time order with zero shuffling. The held-out 2014 records were reserved for final evaluation.</p>
            <ResearchTable label="Chronological data split" headers={["Partition", "Years", "Usable rows"]} rows={[
              ["Train", "2010–2012", "23,334"], ["Validation", "2013", "8,518"], ["Test", "2014", "8,486"],
            ]} />
          </Section>
          <Section index={3}>
            <p>Linear Regression was selected because it had the lowest validation RMSE. MAE and RMSE are expressed in µg/m³.</p>
            <ResearchTable label="Validation model comparison" headers={["Model", "MAE", "RMSE", "R²"]} rows={[
              ["Linear Regression", "13.071", "23.833", "0.941"], ["Random Forest", "13.311", "26.241", "0.928"], ["KNN", "21.871", "35.083", "0.872"],
            ]} />
          </Section>
          <Section index={4}>
            <p>The encoder uses Beijing local time (UTC+8). Hour and month are represented as sine and cosine pairs, with month numbered 1–12. Wind direction becomes four one-hot indicators. The model consumes the features in the order shown below.</p>
            <ResearchTable label="Ordered 17-feature model contract" headers={["Feature", "Input group", "Encoding"]} rows={features} wrap />
          </Section>
          <Section index={5}>
            <p>Across <strong className="metric">8,486</strong> held-out observations, MAE was <strong className="metric">11.8579 µg/m³</strong>, RMSE was <strong className="metric">21.1998 µg/m³</strong>, and R² was <strong className="metric">0.948338</strong>. R² is the regression coefficient of determination and does not measure classification accuracy.</p>
            <ResearchTable label="Test error by measured concentration" headers={["Actual PM2.5 (µg/m³)", "n", "MAE (µg/m³)", "RMSE (µg/m³)"]} rows={[
              ["≤150", "6,787", "9.582", "16.184"], [">150 to ≤300", "1,261", "18.371", "29.856"], [">300", "438", "28.378", "45.637"],
            ]} />
            <p className="mt-3 text-sm">These concentration bins are used only to compare model errors across the test set.</p>
          </Section>
          <Section index={6}>
            <p>Permutation importance measures how much RMSE increases after a feature’s values are shuffled. The five reported values describe the fitted model’s sensitivity and do not establish causation.</p>
            <ImportanceChart />
          </Section>
          <Section index={7}>
            <p>The Next.js App Router serves the interface. Vercel Python Serverless Functions load the fitted artifact for <code className="metric">POST /api/predict</code> and run inference over the selected 2014 test records for <code className="metric">GET /api/analytics</code>. Missing test hours remain explicit gaps.</p>
          </Section>
          <Section index={8}>
            <ul className="list-disc space-y-2 pl-5">
              <li>Evaluation covers historical Beijing observations only.</li>
              <li>Estimation requires target-hour meteorology and measured PM2.5 from 1, 3, and 24 hours earlier.</li>
              <li>The model provides point estimates without calibrated prediction intervals.</li>
              <li>Linear regression can produce negative estimates. Aeris reports them as returned.</li>
              <li>The highest observed concentration bin had the largest MAE and RMSE in the test set.</li>
            </ul>
          </Section>
          <Section index={9}>
            <ul className="space-y-2">
              <li>Liang et al. (2015). <a className="text-primary underline underline-offset-4" href="https://doi.org/10.1098/rspa.2015.0257">Assessing Beijing’s PM2.5 pollution</a>.</li>
              <li>UCI Machine Learning Repository. <a className="text-primary underline underline-offset-4" href="https://archive.ics.uci.edu/dataset/381/beijing%2Bpm2%2B5%2Bdata">Beijing PM2.5 dataset</a>.</li>
              <li>scikit-learn documentation. <a className="text-primary underline underline-offset-4" href="https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LinearRegression.html">Linear Regression</a> and <a className="text-primary underline underline-offset-4" href="https://scikit-learn.org/stable/modules/permutation_importance.html">permutation feature importance</a>.</li>
            </ul>
          </Section>
        </div>
      </div>
    </article>
  );
}
