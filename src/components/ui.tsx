import { useId, type ReactNode } from 'react'
import { ftToMm, inToMm, mmToFt, mmToIn, mmToM, toCanonicalMm, type UnitSystem } from '@/engine'
import { useI18n } from '@/i18n'

function roundDisplay(value: number): number {
  return Math.round(value * 10000) / 10000
}

/**
 * The kit.
 *
 * Every button and every field in the app comes from here, so the app looks
 * like one thing. The rules are the ones the sibling app follows: a card has
 * a title and an optional badge, a field always has a label, and the numbers
 * line up.
 */

export function Card({
  children,
  className = '',
  title,
  action,
  testId,
}: {
  children: ReactNode
  className?: string
  title?: string
  action?: ReactNode
  testId?: string
}) {
  return (
    <section className={`card ${className}`} data-testid={testId}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-ink-800 px-4 py-3">
          {title && <h2 className="text-sm font-semibold text-ink-100">{title}</h2>}
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

export function Labeled({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string
  hint?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs leading-relaxed text-ink-400">{hint}</p>}
    </div>
  )
}

export function NumberField({
  label,
  value,
  onChange,
  unit,
  hint,
  min,
  max,
  step = 1,
  disabled,
  id,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  unit?: string
  hint?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  id?: string
}) {
  // A label that points at nothing is a field with no name, so one is
  // always made.
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <Labeled label={label} hint={hint} htmlFor={inputId}>
      <div className="relative">
        <input
          id={inputId}
          type="number"
          inputMode="decimal"
          className={`field ${unit ? 'pe-12' : ''}`}
          value={Number.isFinite(value) ? value : 0}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(e) => {
            const n = Number(e.target.value)
            onChange(Number.isFinite(n) ? n : 0)
          }}
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs font-medium text-ink-400">
            {unit}
          </span>
        )}
      </div>
    </Labeled>
  )
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  disabled,
  id,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
  disabled?: boolean
  id?: string
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <Labeled label={label} hint={hint} htmlFor={inputId}>
      <input
        id={inputId}
        type="text"
        className="field"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </Labeled>
  )
}

/**
 * A length, for the size of a room.
 *
 * The engine works in millimetres and so does this field. What the reader
 * sees is metres in metric and feet in imperial, because that is what a room
 * is measured in.
 */
export function LengthField({
  label,
  canonicalMm,
  onChange,
  units,
  hint,
  min,
  max,
  step,
  disabled,
  id,
}: {
  label: string
  canonicalMm: number
  onChange: (mm: number) => void
  units: UnitSystem
  hint?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  id?: string
}) {
  const metric = units === 'metric'
  const display = roundDisplay(metric ? mmToM(canonicalMm) : mmToFt(canonicalMm))
  const unit = metric ? 'm' : 'ft'
  return (
    <NumberField
      id={id}
      label={label}
      value={display}
      onChange={(v) => onChange(metric ? toCanonicalMm(v, 'metric') : ftToMm(v))}
      unit={unit}
      hint={hint}
      min={min ?? 0}
      max={max}
      step={step ?? (metric ? 0.1 : 0.5)}
      disabled={disabled}
    />
  )
}

/**
 * A small length, for a tile size or a joint.
 *
 * These are quoted in inches by everybody who lays tile, and in millimetres
 * everywhere else.
 */
export function SizeField({
  label,
  canonicalMm,
  onChange,
  units,
  hint,
  min,
  max,
  step,
  disabled,
  id,
}: {
  label: string
  canonicalMm: number
  onChange: (mm: number) => void
  units: UnitSystem
  hint?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  id?: string
}) {
  const metric = units === 'metric'
  const display = roundDisplay(metric ? canonicalMm : mmToIn(canonicalMm))
  return (
    <NumberField
      id={id}
      label={label}
      value={display}
      onChange={(v) => onChange(metric ? v : inToMm(v))}
      unit={metric ? 'mm' : '"'}
      hint={hint}
      min={min ?? 0}
      max={max}
      step={step ?? (metric ? 1 : 0.25)}
      disabled={disabled}
    />
  )
}

/** A colour, for the grout. */
export function ColorField({
  label,
  value,
  onChange,
  hint,
  disabled,
  id,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
  disabled?: boolean
  id?: string
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const { t } = useI18n()
  return (
    <Labeled label={label} hint={hint} htmlFor={inputId}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={inputId}
          type="color"
          className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-ink-700 bg-ink-850 p-1"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          type="text"
          className="field min-w-0 flex-1"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          aria-label={t('hexColourAria', { label })}
        />
      </div>
    </Labeled>
  )
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
  disabled,
  id,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  hint?: string
  disabled?: boolean
  id?: string
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <Labeled label={label} hint={hint} htmlFor={inputId}>
      <select
        id={inputId}
        className="field appearance-none bg-[length:0.7rem] pe-8"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 16 16\' fill=\'%238b95a6\'%3E%3Cpath d=\'M4.5 6.5 8 10l3.5-3.5z\'/%3E%3C/svg%3E")',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 0.6rem center',
        }}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-ink-900">
            {o.label}
          </option>
        ))}
      </select>
    </Labeled>
  )
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  size = 'md',
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; id?: string }[]
  label?: string
  size?: 'sm' | 'md'
}) {
  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div
        role="radiogroup"
        aria-label={label}
        className="flex w-full flex-wrap rounded-xl border border-ink-700 bg-ink-850 p-1"
      >
        {options.map((o) => {
          const active = o.value === value
          return (
            <button
              key={o.value}
              id={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.value)}
              className={`min-w-0 flex-1 rounded-lg text-center font-medium transition-colors ${
                size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'
              } ${
                active
                  ? 'bg-clay-500 text-white'
                  : 'text-ink-300 hover:bg-ink-800 hover:text-ink-100'
              }`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
  disabled,
  id,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  hint?: string
  disabled?: boolean
  id?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink-100">{label}</p>
        {hint && <p className="mt-0.5 text-xs leading-relaxed text-ink-400">{hint}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        dir="ltr"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-8 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
          checked ? 'bg-clay-500' : 'bg-ink-700'
        }`}
      >
        <span
          className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-3' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}

export function StatTile({
  label,
  value,
  sub,
  accent = false,
  testId,
}: {
  label: string
  value: string
  sub?: string
  accent?: boolean
  testId?: string
}) {
  return (
    <div className="rounded-xl border border-ink-800 bg-ink-850 px-3 py-2.5" data-testid={testId}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">{label}</p>
      <p
        className={`mt-1 text-lg font-semibold leading-tight tnum ${
          accent ? 'text-clay-400' : 'text-ink-100'
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-0.5 text-xs leading-snug text-ink-400">{sub}</p>}
    </div>
  )
}

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode
  tone?: 'neutral' | 'warn' | 'good'
  className?: string
}) {
  const tones = {
    neutral: 'border-ink-700 bg-ink-800 text-ink-300',
    warn: 'border-alert-600/40 bg-alert-600/15 text-alert-400',
    good: 'border-meadow-600/40 bg-meadow-600/15 text-meadow-400',
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

export function Callout({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warn' | 'error' | 'good'
  title?: string
  children: ReactNode
}) {
  const tones = {
    info: 'border-ink-700 bg-ink-850',
    warn: 'border-alert-600/40 bg-alert-600/10',
    error: 'border-alert-600/50 bg-alert-600/15',
    good: 'border-meadow-600/40 bg-meadow-600/10',
  }
  const isPrimitive = typeof children === 'string' || typeof children === 'number'
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${tones[tone]}`}
    >
      {title && <p className="mb-1 font-semibold text-ink-100">{title}</p>}
      {isPrimitive ? (
        <p className="text-ink-300">{children}</p>
      ) : (
        <div className="text-ink-300">{children}</div>
      )}
    </div>
  )
}
