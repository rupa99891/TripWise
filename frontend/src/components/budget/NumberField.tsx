interface NumberFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  min?: number
  max?: number
  step?: string
  suffix?: string
  hint?: string
}

/** Labelled numeric input used throughout the planning workflow. */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
  hint,
}: NumberFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="label">{label}</label>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="input pr-12"
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm font-medium text-slate-400">
            {suffix}
          </span>
        ) : null}
      </div>
      {hint ? <p className="text-xs text-slate-400">{hint}</p> : null}
    </div>
  )
}