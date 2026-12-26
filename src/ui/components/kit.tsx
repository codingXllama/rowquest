import { ArrowLeft, Bluetooth, BluetoothConnected, BluetoothSearching, Check, Gamepad2, Star, TriangleAlert } from 'lucide-react'
import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { Metric, Reading, Source } from '../../domain/telemetry/types'
import { formatMetric, METRIC_LABELS } from '../../domain/format'
import { go, useApp, useRower } from '../context'

const LOOKS = {
  primary: 'bg-sun text-deep font-semibold hover:bg-[#ffdc8a]',
  plain: 'bg-reef/90 text-foam border border-(--line) hover:bg-[#1c4a55]',
  quiet: 'text-foam hover:bg-white/10',
  danger: 'bg-[#6e2a1e] text-foam border border-ember/60 hover:bg-[#853424]',
}
export function Button({ look = 'plain', big, className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof LOOKS; big?: boolean }) {
  const app = useApp()
  return (
    <button type="button" {...rest}
      onPointerDown={e => { app.ports.audio.unlock(); app.ports.audio.cue('press'); rest.onPointerDown?.(e) }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl transition-colors disabled:opacity-45 disabled:pointer-events-none ${big ? 'min-h-14 px-6 text-lg' : 'min-h-11 px-4'} ${LOOKS[look]} ${className}`}>
      {children}
    </button>
  )
}

export function Page({ title, intro, back = 'menu', actions, children, wide }: { title: string; intro?: string; back?: string; actions?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <main className={`rise mx-auto w-full px-4 pb-16 pt-4 sm:px-6 sm:pt-6 ${wide ? 'max-w-7xl' : 'max-w-4xl'}`}>
      <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <Button look="quiet" className="-ml-2 px-3" onClick={() => go(back)} aria-label="Back"><ArrowLeft aria-hidden size={24} /></Button>
        <h1 className="mr-auto text-4xl sm:text-5xl">{title}</h1>
        {actions}
        <DeviceBadge />
      </header>
      {intro && <p className="mb-6 max-w-2xl text-lg text-mist">{intro}</p>}
      {children}
    </main>
  )
}
export const Panel = ({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`glass p-4 sm:p-5 ${className}`}>{title && <h2 className="mb-3 text-2xl">{title}</h2>}{children}</section>
)

export function DeviceBadge() {
  const phase = useRower(s => s.connection.phase), name = useRower(s => s.name), simulated = useRower(s => s.simulated)
  const [Icon, text] = phase === 'streaming' ? [simulated ? Gamepad2 : BluetoothConnected, name ?? 'Connected'] as const
    : phase === 'reconnecting' ? [BluetoothSearching, 'Reconnecting…'] as const
      : phase === 'failed' ? [TriangleAlert, 'Not connected'] as const
        : phase === 'idle' ? [Bluetooth, 'Connect rower'] as const : [BluetoothSearching, 'Connecting…'] as const
  return <Button look="quiet" className={`max-w-56 px-3 ${phase === 'streaming' ? 'text-zone' : phase === 'failed' ? 'text-ember' : ''}`} onClick={() => go('connect')}><Icon aria-hidden size={20} className="shrink-0" /><span className="truncate">{text}</span></Button>
}

export function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`flex min-h-12 items-center gap-4 py-2 ${disabled ? 'opacity-50' : ''}`}>
      <span className="mr-auto"><span className="block font-medium">{label}</span>{hint && <span className="block text-mist">{hint}</span>}</span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-8 w-14 shrink-0 rounded-full border border-(--line) bg-deep transition-colors after:absolute after:left-1 after:top-1 after:size-5.5 after:rounded-full after:bg-mist after:transition-transform peer-checked:bg-zone peer-checked:after:translate-x-6 peer-checked:after:bg-deep peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-sun" />
    </label>
  )
}

export function Choices<T extends string | number>({ label, value, options, onChange, hint }: { label: string; value: T; options: readonly { value: T; name: string; disabled?: boolean }[]; onChange: (v: T) => void; hint?: string }) {
  const name = useId()
  return (
    <fieldset className="py-2">
      <legend className="mb-2 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(o => (
          <label key={o.value} className={`flex min-h-11 items-center gap-2 rounded-xl border px-4 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sun ${o.value === value ? 'border-sun bg-sun/15' : 'border-(--line) bg-deep/50 hover:bg-white/10'} ${o.disabled ? 'opacity-45' : ''}`}>
            <input type="radio" name={name} className="sr-only" checked={o.value === value} disabled={o.disabled} onChange={() => onChange(o.value)} />
            {o.value === value && <Check aria-hidden size={18} className="text-sun" />}{o.name}
          </label>
        ))}
      </div>
      {hint && <p className="mt-2 text-mist">{hint}</p>}
    </fieldset>
  )
}

export function Slider({ label, value, min, max, step = 1, show, onChange }: { label: string; value: number; min: number; max: number; step?: number; show: string; onChange: (v: number) => void }) {
  return (
    <label className="block py-2">
      <span className="flex justify-between gap-4 font-medium"><span>{label}</span><span className="figures text-xl">{show}</span></span>
      <input type="range" className="mt-1 h-8 w-full accent-sun" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={e => onChange(Number(e.target.value))} />
    </label>
  )
}

export const sourceTag = (s: Source) => (s === 'estimated' ? 'estimated' : s === 'simulated' ? 'demo' : '')
export function MetricCard({ metric, reading, label }: { metric: Metric; reading: Reading | null | undefined; label?: string }) {
  const { name, unit } = METRIC_LABELS[metric]
  return (
    <div className="glass flex min-h-28 flex-col justify-between p-4" data-metric={metric}>
      <span className="text-mist">{label ?? name}</span>
      {reading
        ? <span className="flex flex-wrap items-baseline gap-x-2"><span className="figures text-4xl font-semibold">{formatMetric(metric, reading.value)}</span><span className="text-mist">{unit}</span>{sourceTag(reading.source) && <span className="rounded bg-white/10 px-1.5 text-sm text-mist">{sourceTag(reading.source)}</span>}</span>
        : <span className="text-lg text-mist">Not available</span>}
    </div>
  )
}
export const Stars = ({ n, size = 20 }: { n: number; size?: number }) => (
  <span role="img" aria-label={`${n} of 3 stars`} className="inline-flex gap-1">{[1, 2, 3].map(i => <Star key={i} aria-hidden size={size} className={i <= n ? 'fill-sun text-sun' : 'text-mist/50'} />)}</span>
)
export const Bar = ({ value, label }: { value: number; label: string }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full bg-sun transition-[width] duration-500" style={{ width: `${value * 100}%` }} /></div>
)
export const Notice = ({ tone = 'info', children }: { tone?: 'info' | 'warn'; children: ReactNode }) => (
  <div role={tone === 'warn' ? 'alert' : 'status'} className={`glass flex gap-3 p-4 ${tone === 'warn' ? 'border-ember/60' : ''}`}>{tone === 'warn' && <TriangleAlert aria-hidden className="mt-0.5 shrink-0 text-ember" size={20} />}<div className="min-w-0">{children}</div></div>
)
