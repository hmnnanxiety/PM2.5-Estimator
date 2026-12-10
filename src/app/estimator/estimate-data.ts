export const example = {
  date: "2010-01-03",
  hour: "0",
  TEMP: "-6",
  DEWP: "-7",
  PRES: "1027",
  Iws: "58.56",
  Is: "4",
  Ir: "0",
  cbwd: "SE",
  "PM_2.5_Lag_1": "126",
  "PM_2.5_Lag_3": "164",
  "PM_2.5_Lag_24": "129",
};

export type FieldName = keyof typeof example;
export type Inputs = Record<FieldName, string>;
export type FieldErrors = Partial<Record<FieldName, string>>;

export const emptyInputs = Object.fromEntries(
  Object.keys(example).map((name) => [name, ""]),
) as Inputs;

export const directions = [
  ["NE", "Northeast (NE)"],
  ["NW", "Northwest (NW)"],
  ["SE", "Southeast (SE)"],
  ["cv", "Calm or variable (cv)"],
] as const;

export const concentrationUnit = "µg/m³";

type Field = {
  name: FieldName;
  label: string;
  tip: string;
  unit?: string;
  min?: number;
  max?: number;
  integer?: boolean;
};

export const groups: { label: string; description?: string; fields: Field[] }[] = [
  {
    label: "Temporal (UTC+8)",
    fields: [
      { name: "date", label: "Date", tip: "Use the local calendar date in Beijing time (UTC+8)." },
      { name: "hour", label: "Hour", unit: "h", min: 0, max: 23, integer: true, tip: "Use the local hour on a 24-hour clock. Enter 0 for midnight." },
    ],
  },
  {
    label: "Atmospheric",
    fields: [
      { name: "TEMP", label: "Air temperature", unit: "°C", tip: "Air temperature at the target hour." },
      { name: "DEWP", label: "Dew point", unit: "°C", tip: "The temperature at which moisture in the air begins to condense." },
      { name: "PRES", label: "Air pressure", unit: "hPa", min: 0, tip: "Enter a pressure greater than zero." },
      { name: "Iws", label: "Cumulated wind speed", unit: "m/s", min: 0, tip: "Use the accumulated wind speed recorded for the target hour." },
      { name: "Is", label: "Cumulated snow hours", unit: "h", min: 0, integer: true, tip: "Enter the accumulated hours of snowfall as a whole number." },
      { name: "Ir", label: "Cumulated rain hours", unit: "h", min: 0, integer: true, tip: "Enter the accumulated hours of rain as a whole number." },
      { name: "cbwd", label: "Combined wind direction", tip: "Choose the recorded wind category. Use cv for calm or variable wind." },
    ],
  },
  {
    label: "Historical PM2.5",
    description: "All three prior readings are required.",
    fields: [
      { name: "PM_2.5_Lag_1", label: "1 hour earlier", unit: concentrationUnit, min: 0, tip: "PM2.5 measured exactly one hour before the target time." },
      { name: "PM_2.5_Lag_3", label: "3 hours earlier", unit: concentrationUnit, min: 0, tip: "PM2.5 measured exactly three hours before the target time." },
      { name: "PM_2.5_Lag_24", label: "24 hours earlier", unit: concentrationUnit, min: 0, tip: "PM2.5 measured at the same local hour on the previous day." },
    ],
  },
];

export const features: [string, string, string][] = [
  ["DEWP", "Atmospheric", "Dew point in °C, passed through."],
  ["TEMP", "Atmospheric", "Air temperature in °C, passed through."],
  ["PRES", "Atmospheric", "Air pressure in hPa, passed through."],
  ["Iws", "Atmospheric", "Cumulated wind speed, passed through."],
  ["Is", "Atmospheric", "Cumulated snow hours, passed through."],
  ["Ir", "Atmospheric", "Cumulated rain hours, passed through."],
  ["PM_2.5_Lag_1", "Historical PM2.5", "Reading from 1 hour earlier, passed through."],
  ["PM_2.5_Lag_3", "Historical PM2.5", "Reading from 3 hours earlier, passed through."],
  ["PM_2.5_Lag_24", "Historical PM2.5", "Reading from 24 hours earlier, passed through."],
  ["hour_sin", "Temporal", "sin(2π × hour / 24)"],
  ["hour_cos", "Temporal", "cos(2π × hour / 24)"],
  ["month_sin", "Temporal", "sin(2π × calendar month / 12)"],
  ["month_cos", "Temporal", "cos(2π × calendar month / 12)"],
  ...directions.map(([value, label]): [string, string, string] => [
    `cbwd_${value}`, "Atmospheric", `1 for ${label.toLowerCase()}, 0 otherwise.`,
  ]),
];

export type Prediction = {
  prediction: number;
  engineered_features: Record<string, number>;
  warnings: string[];
  model_meta: { name: string; sklearn_version: string; timezone: string };
};

export type Run = {
  id: string;
  createdAt: string;
  inputs: Inputs;
  result: Prediction;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isPrediction(value: unknown): value is Prediction {
  return isRecord(value)
    && Number.isFinite(value.prediction)
    && isRecord(value.engineered_features)
    && features.every(([key]) => Number.isFinite((value.engineered_features as Record<string, unknown>)[key]))
    && Array.isArray(value.warnings)
    && value.warnings.every((warning: unknown) => typeof warning === "string")
    && isRecord(value.model_meta)
    && typeof value.model_meta.name === "string"
    && typeof value.model_meta.sklearn_version === "string"
    && typeof value.model_meta.timezone === "string";
}

export function validate(inputs: Inputs): FieldErrors {
  const errors: FieldErrors = {};
  for (const { fields } of groups) {
    for (const { name, min, max, integer } of fields) {
      const value = inputs[name];
      if (!value) {
        errors[name] = "This field is required.";
      } else if (name === "date") {
        const date = new Date(`${value}T00:00:00Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")
          || !Number.isFinite(date.getTime()) || !date.toISOString().startsWith(value)) {
          errors[name] = "Enter a valid calendar date with a four-digit year.";
        }
      } else if (name === "cbwd") {
        if (!directions.some(([direction]) => direction === value)) {
          errors[name] = "Choose a wind direction.";
        }
      } else {
        const number = Number(value);
        if (!Number.isFinite(number)) errors[name] = "Enter a finite number.";
        else if (integer && !Number.isInteger(number)) errors[name] = "Enter a whole number.";
        else if (name === "PRES" && number <= 0) errors[name] = "Enter a pressure greater than 0.";
        else if (min !== undefined && number < min
          || max !== undefined && number > max) {
          errors[name] = max === undefined ? `Enter a value of at least ${min}.` : `Enter a value from ${min} to ${max}.`;
        }
      }
    }
  }
  return errors;
}

export function targetTime({ date, hour }: Inputs) {
  return `${date} ${String(Number(hour)).padStart(2, "0")}:00`;
}

export function formatEstimate(value: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}
