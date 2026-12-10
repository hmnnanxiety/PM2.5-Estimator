"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  concentrationUnit, directions, emptyInputs, example, features, formatEstimate, groups,
  isPrediction, isRecord, targetTime, validate,
  type FieldErrors, type FieldName, type Inputs, type Run,
} from "./estimate-data";
import { updateEstimateHistory, useEstimateHistory } from "./estimate-history";
import styles from "./estimator.module.css";

export default function Estimator() {
  const [inputs, setInputs] = useState<Inputs>(emptyInputs);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<{ run: Run; revision: number }>();
  const [baseline, setBaseline] = useState<Run>();
  const [requestError, setRequestError] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [revision, setRevision] = useState(0);
  const pending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const history = useEstimateHistory();
  const outdated = result !== undefined && result.revision !== revision;

  function edit(name: FieldName, value: string) {
    setRevision((current) => current + 1);
    const next = { ...inputs, [name]: value };
    setInputs(next);
    setErrors((previous) => previous[name] ? { ...previous, [name]: validate(next)[name] } : previous);
    setNotice("");
  }

  function replaceInputs(next: Inputs, message: string, focus = false) {
    if (Object.entries(next).some(([name, value]) => inputs[name as FieldName] !== value)) {
      setRevision((current) => current + 1);
    }
    setInputs(next);
    setErrors({});
    setRequestError("");
    setNotice(message);
    if (focus) form.current?.querySelector<HTMLInputElement>("#estimate-date")?.focus();
  }

  function reset() {
    replaceInputs(emptyInputs, "Inputs cleared.");
    setResult(undefined);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const invalid = validate(inputs);
    const firstInvalid = Object.keys(invalid)[0];
    setErrors(invalid);
    setNotice("");
    if (firstInvalid) {
      setNotice("Check the highlighted fields before running an estimate.");
      const field = event.currentTarget.elements.namedItem(firstInvalid);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    pending.current = true;
    setLoading(true);
    setRequestError("");
    const submittedRevision = revision;
    const body = Object.fromEntries(Object.entries(inputs).map(([key, value]) => [
      key, key === "date" || key === "cbwd" ? value : Number(value),
    ]));

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
      const payload: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        setRequestError(isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : "The prediction service is unavailable. Try again.");
        return;
      }
      if (!isPrediction(payload)) {
        setRequestError("The prediction service returned an incomplete result. Try again.");
        return;
      }
      const run = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), inputs, result: payload };
      setResult({ run, revision: submittedRevision });
      setStorageAvailable(updateEstimateHistory((runs) => [run, ...runs]));
    } catch (error) {
      setRequestError(error instanceof DOMException && error.name === "TimeoutError"
        ? "The prediction took too long. Try again."
        : "Could not reach the prediction service. Try again.");
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      <div className={styles.workspace}>
        <form ref={form} className={styles.form} onSubmit={submit} noValidate>
          {groups.map(({ label, description, fields }) => (
            <fieldset key={label} className={styles.group}>
              <legend>{label}</legend>
              {description && <p className={styles.groupNote}>{description}</p>}
              <div className={styles.fields}>
                {fields.map(({ name, label, tip, unit, min, max, integer }) => {
                  const id = `estimate-${name}`;
                  const error = errors[name];
                  const control = {
                    id, name, value: inputs[name], required: true,
                    "aria-invalid": error ? true : undefined,
                    "aria-describedby": [`${id}-tip`, unit && `${id}-unit`, error && `${id}-error`].filter(Boolean).join(" "),
                    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => edit(name, event.target.value),
                  };
                  return (
                    <div className={styles.field} key={name}>
                      <label htmlFor={id}>{label}</label>
                      <details className={styles.tip} name="estimator-field-help">
                        <summary aria-label={`Help for ${label}`}>?</summary>
                        <p id={`${id}-tip`}>{tip}</p>
                      </details>
                      <div className={styles.control}>
                        {name === "cbwd" ? (
                          <select {...control}>
                            <option value="">Select direction</option>
                            {directions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                          </select>
                        ) : (
                          <input {...control} type={name === "date" ? "date" : "number"} min={min} max={max}
                            step={name === "date" || integer ? undefined : "any"} />
                        )}
                        {unit && <span className="metric" id={`${id}-unit`}>{unit}</span>}
                      </div>
                      {error && <p id={`${id}-error`} className={styles.fieldError}>{error}</p>}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className={styles.actions}>
            <button className={styles.primary} type="submit" disabled={loading}>
              {loading ? "Calculating…" : "Run estimation"}
            </button>
            <button className={styles.secondary} type="button" onClick={() => replaceInputs(example, "Historical Beijing record loaded.")}>
              Load example
            </button>
            <button className={styles.textButton} type="button" disabled={loading} onClick={reset}>Reset</button>
          </div>
          <p className={styles.formNote}>Example data comes from a historical Beijing record.</p>
          <p className={styles.notice} role="status">{notice}</p>
        </form>

        <section className={styles.result} aria-labelledby="estimate-result">
          <div className={styles.resultHeading}>
            <h2 id="estimate-result">PM2.5 estimate</h2>
            {outdated && <span className={styles.outdated}>Outdated</span>}
          </div>
          {requestError && <p className={styles.requestError} role="alert">{requestError}</p>}
          <div role="status" aria-atomic="true">
            {loading ? (
              <p className={styles.resultMessage}>Calculating your PM2.5 estimate…</p>
            ) : result ? (
              <>
                <p className={`metric ${styles.prediction}`}>
                  {formatEstimate(result.run.result.prediction)} <span>{concentrationUnit}</span>
                </p>
                {outdated && <p className={styles.resultNote}>Inputs changed. Run a new estimate to update this result.</p>}
                <dl className={styles.resultDetails}>
                  <div><dt>Target time</dt><dd className="metric">{targetTime(result.run.inputs)} (UTC+8)</dd></div>
                  <div><dt>Model</dt><dd>{result.run.result.model_meta.name}</dd></div>
                  <div><dt>Dataset test MAE</dt><dd className="metric">11.86 {concentrationUnit}</dd></div>
                </dl>
                <p className={styles.resultNote}>Average absolute error across the test dataset. This metric gives no uncertainty interval for this estimate.</p>
                {result.run.result.warnings.length > 0 && (
                  <ul className={styles.warnings} aria-label="Model warnings">
                    {result.run.result.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                  </ul>
                )}
              </>
            ) : !requestError && (
              <p className={styles.resultMessage}>No estimation yet. Enter atmospheric conditions to get started.</p>
            )}
          </div>
        </section>
      </div>

      <details className={styles.inspector}>
        <summary>Feature Engineering Inspector</summary>
        {result ? (
          <div className={styles.tableFrame} tabIndex={0} role="region" aria-label="Engineered features table">
            <table>
              <thead><tr><th scope="col">Feature</th><th scope="col">Exact value</th><th scope="col">Source group</th><th scope="col">Encoding</th></tr></thead>
              <tbody>
                {features.map(([name, source, encoding]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th><td>{String(result.run.result.engineered_features[name])}</td>
                    <td>{source}</td><td>{encoding}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={styles.groupNote}>Run an estimate to see the 17 features sent to the model.</p>}
      </details>

      <section className={styles.extension} aria-labelledby="scenario-comparison">
        <h2 id="scenario-comparison">Scenario Comparison</h2>
        <p className={styles.groupNote}>Change one or more inputs to explore how sensitive the model is to those conditions.</p>
        <div className={styles.actions}>
          <button className={styles.secondary} type="button" disabled={!result || loading || outdated || baseline?.id === result?.run.id}
            onClick={() => {
              if (result) {
                setBaseline(result.run);
                setNotice("Baseline saved.");
              }
            }}>
            {baseline ? "Replace baseline" : "Save as baseline"}
          </button>
          {baseline && (
            <button className={styles.secondary} type="button"
              onClick={() => replaceInputs(baseline.inputs, "Baseline inputs copied. Edit the inputs and run a new estimate.", true)}>
              Duplicate baseline inputs
            </button>
          )}
        </div>
        {baseline && <Comparison baseline={baseline} scenario={result?.run} outdated={outdated} />}
      </section>

      <section className={styles.extension} aria-labelledby="estimation-history">
        <div className={styles.historyHeading}>
          <h2 id="estimation-history">Estimation History</h2>
          {history.length > 0 && (
            <button className={styles.textButton} type="button" onClick={() => setStorageAvailable(updateEstimateHistory(() => []))}>
              Clear all
            </button>
          )}
        </div>
        <p className={styles.groupNote}>Up to 20 completed runs are saved in this browser.</p>
        {!storageAvailable && <p role="status">Browser storage is unavailable. History is available on this page for now.</p>}
        {history.length === 0 ? <p className={styles.emptyHistory}>No saved runs yet.</p> : (
          <ul className={styles.historyList}>
            {history.map((run) => (
              <li key={run.id}>
                <div className={styles.historyRun}>
                  <strong className="metric">{formatEstimate(run.result.prediction)} {concentrationUnit}</strong>
                  <span className="metric">{targetTime(run.inputs)} (UTC+8)</span>
                  <span>Air {run.inputs.TEMP} °C · Pressure {run.inputs.PRES} hPa · Wind {run.inputs.cbwd}</span>
                  <time dateTime={run.createdAt}>Run at {run.createdAt.slice(0, 16).replace("T", " ")} UTC</time>
                </div>
                <div className={styles.actions}>
                  <button className={styles.secondary} type="button"
                    onClick={() => replaceInputs(run.inputs, "Saved inputs restored.", true)}>Restore inputs</button>
                  <button className={styles.textButton} type="button" aria-label={`Delete run for ${targetTime(run.inputs)}. Saved at ${run.createdAt}.`}
                    onClick={() => setStorageAvailable(updateEstimateHistory((runs) => runs.filter(({ id }) => id !== run.id)))}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Comparison({ baseline, scenario, outdated }: { baseline: Run; scenario?: Run; outdated: boolean }) {
  const comparison = scenario && scenario.id !== baseline.id ? scenario : undefined;
  const previous = baseline.result.prediction;
  const change = comparison ? comparison.result.prediction - previous : undefined;
  const percent = change !== undefined && previous !== 0 ? change / previous * 100 : undefined;

  return (
    <>
      <dl className={styles.comparison}>
        <div>
          <dt>Baseline</dt>
          <dd className="metric">{formatEstimate(previous)} {concentrationUnit}</dd>
          <dd className={styles.groupNote}>{targetTime(baseline.inputs)} (UTC+8)</dd>
        </div>
        <div>
          <dt>Scenario{comparison && outdated ? " (Outdated)" : ""}</dt>
          <dd className={comparison ? "metric" : styles.groupNote}>
            {comparison ? `${formatEstimate(comparison.result.prediction)} ${concentrationUnit}` : "Run an estimate to compare."}
          </dd>
          {comparison && <dd className={styles.groupNote}>{targetTime(comparison.inputs)} (UTC+8)</dd>}
        </div>
      </dl>
      {change !== undefined && (
        <p className={styles.change}>
          Change from baseline <strong className="metric">{change > 0 ? "+" : ""}{formatEstimate(change)} {concentrationUnit}</strong>
          {percent !== undefined && <span className="metric"> ({percent > 0 ? "+" : ""}{formatEstimate(percent)}%)</span>}
        </p>
      )}
    </>
  );
}
