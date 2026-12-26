import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const o = new ResizeObserver(() => setWidth(Math.max(200, el.clientWidth)))
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, width] as const
}
const niceStep = (span: number, target: number, time = false) => {
  if (time) return [5, 10, 15, 30, 60, 120, 300].find(s => s >= span / target) ?? 600
  const raw = Math.max(span / target, 1e-6), p = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].map(m => m * p).find(s => s >= raw)!
}

export interface Point { x: number; y: number | null }
interface LineProps { title: string; points: Point[]; formatX: (x: number) => string; formatY: (y: number) => string; unit?: string; note?: string; invert?: boolean; fromZero?: boolean; dots?: boolean; /** The values are seconds, so ticks fall on whole minutes or parts of one. */ time?: boolean; xName?: string }

/** One measure over time. Gaps in the data stay gaps. */
export function LineChart({ title, points, formatX, formatY, unit = '', note, invert, fromZero, dots, time, xName = 'Time' }: LineProps) {
  const [ref, width] = useWidth()
  const [at, setAt] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const id = useId()
  const known = points.filter((p): p is { x: number; y: number } => p.y !== null)
  if (known.length < 2) {
    return <figure className="glass m-0 p-4"><figcaption className="font-display text-xl font-semibold">{title}</figcaption><p className="py-8 text-mist">{known.length ? 'Not enough data yet.' : 'Not available. The device did not send this.'}</p></figure>
  }
  const H = 180, L = 50, R = 14, T = 12, B = 26
  const ys = known.map(p => p.y), lo0 = fromZero ? 0 : Math.min(...ys), hi0 = Math.max(...ys)
  const pad = Math.max((hi0 - lo0) * 0.12, Math.abs(hi0) * 0.02, 0.5), step = niceStep(hi0 - lo0 + 2 * pad, 4, time)
  const lo = fromZero ? 0 : Math.max(lo0 >= 0 ? 0 : -Infinity, Math.floor((lo0 - pad) / step) * step), hi = Math.ceil((hi0 + pad) / step) * step
  const x0 = points[0]!.x, x1 = points.at(-1)!.x || 1
  const X = (x: number) => L + ((x - x0) / (x1 - x0 || 1)) * (width - L - R)
  const Y = (y: number) => { const t = (y - lo) / (hi - lo); return T + (invert ? t : 1 - t) * (H - T - B) }
  let path = '', open = false
  for (const p of points) {
    if (p.y === null) { open = false; continue }
    path += `${open ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`
    open = true
  }
  const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step)
  const nearest = (px: number) => points.reduce((best, p, i) => (Math.abs(X(p.x) - px) < Math.abs(X(points[best]!.x) - px) ? i : best), 0)
  const move = (e: PointerEvent) => setAt(nearest(e.clientX - e.currentTarget.getBoundingClientRect().left))
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    setAt(a => Math.min(points.length - 1, Math.max(0, (a ?? 0) + (e.key === 'ArrowRight' ? 1 : -1))))
  }
  const sel = at === null ? null : points[at]
  const xs = width < 420 ? [0, 1] : [0, 0.5, 1]
  return (
    <figure className="glass m-0 p-4">
      <figcaption id={id} className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-display text-xl font-semibold">{title}{unit && <span className="ml-2 font-sans text-base font-normal text-mist">{unit}</span>}</span>
        <button type="button" className="min-h-9 text-mist underline underline-offset-4" onClick={() => setTable(!table)}>{table ? 'Show chart' : 'Show table'}</button>
      </figcaption>
      <div ref={ref} className="relative">
        {table ? (
          <div className="max-h-52 overflow-auto"><table className="w-full text-left"><thead className="sticky top-0 bg-pool"><tr><th className="py-1">{xName}</th><th>{title}</th></tr></thead>
            <tbody>{points.filter((_, i) => i % Math.ceil(points.length / 60) === 0).map(p => <tr key={p.x} className="border-t border-(--line)"><td className="py-1">{formatX(p.x)}</td><td>{p.y === null ? 'Not available' : `${formatY(p.y)} ${unit}`}</td></tr>)}</tbody></table></div>
        ) : (
          <svg width={width} height={H} role="img" aria-labelledby={id} tabIndex={0} className="block touch-pan-y" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
            {ticks.map(t => <g key={t}><line x1={L} x2={width - R} y1={Y(t)} y2={Y(t)} stroke="var(--line)" /><text x={L - 8} y={Y(t) + 4} textAnchor="end" fontSize="13" fill="var(--color-mist)">{formatY(t)}</text></g>)}
            {xs.map(t => <text key={t} x={L + t * (width - L - R)} y={H - 6} textAnchor={t === 0 ? 'start' : t === 1 ? 'end' : 'middle'} fontSize="13" fill="var(--color-mist)">{formatX(x0 + t * (x1 - x0))}</text>)}
            <path d={path} fill="none" stroke="var(--color-zone)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {dots && known.map(p => <circle key={p.x} cx={X(p.x)} cy={Y(p.y)} r="4" fill="var(--color-zone)" stroke="var(--color-pool)" strokeWidth="2" />)}
            {sel && <><line x1={X(sel.x)} x2={X(sel.x)} y1={T} y2={H - B} stroke="var(--color-foam)" opacity=".5" />{sel.y !== null && <circle cx={X(sel.x)} cy={Y(sel.y)} r="5" fill="var(--color-sun)" stroke="var(--color-pool)" strokeWidth="2" />}</>}
          </svg>
        )}
        {!table && sel && <div role="status" className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg border border-(--line) bg-deep px-3 py-1.5" style={{ left: Math.min(Math.max(X(sel.x), 70), width - 80), transform: 'translateX(-50%)' }}><b className="figures text-lg">{sel.y === null ? 'Not available' : `${formatY(sel.y)} ${unit}`}</b> <span className="text-mist">{formatX(sel.x)}</span></div>}
      </div>
      {note && <p className="mt-1 text-mist">{note}</p>}
    </figure>
  )
}

export function BarChart({ title, bars, format, note }: { title: string; bars: { label: string; full: string; value: number }[]; format: (v: number) => string; note?: string }) {
  const [ref, width] = useWidth()
  const [at, setAt] = useState<number | null>(null)
  const id = useId()
  const H = 180, L = 44, B = 26, T = 14, max = Math.max(1, ...bars.map(b => b.value)), step = niceStep(max, 3), top = Math.ceil(max / step) * step
  const slot = (width - L) / bars.length, w = Math.min(36, slot - 4), Y = (v: number) => T + (1 - v / top) * (H - T - B)
  const every = Math.ceil(46 / slot), sel = at === null ? null : bars[at]
  return (
    <figure className="glass m-0 p-4">
      <figcaption id={id} className="mb-2 font-display text-xl font-semibold">{title}</figcaption>
      <div ref={ref} className="relative">
        <svg width={width} height={H} role="img" aria-labelledby={id} className="block" onPointerLeave={() => setAt(null)}>
          {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map(t => <g key={t}><line x1={L} x2={width} y1={Y(t)} y2={Y(t)} stroke="var(--line)" /><text x={L - 8} y={Y(t) + 4} textAnchor="end" fontSize="13" fill="var(--color-mist)">{t}</text></g>)}
          {bars.map((b, i) => {
            const x = L + i * slot + (slot - w) / 2, y = Y(b.value), h = H - B - y, r = Math.min(4, h)
            return <g key={i} tabIndex={0} role="img" aria-label={`${b.full}: ${format(b.value)}`} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}>
              <rect x={L + i * slot} y={T} width={slot} height={H - T - B} fill="transparent" />
              {b.value > 0 && <path d={`M${x} ${H - B}V${y + r}q0-${r} ${r}-${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${H - B}Z`} fill={at === i ? 'var(--color-sun)' : 'var(--color-zone)'} />}
              {(bars.length - 1 - i) % every === 0 && <text x={x + w / 2} y={H - 6} textAnchor="middle" fontSize="13" fill="var(--color-mist)">{b.label}</text>}
            </g>
          })}
        </svg>
        {sel && <div role="status" className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg border border-(--line) bg-deep px-3 py-1.5" style={{ left: Math.min(Math.max(L + (at! + 0.5) * slot, 90), width - 90), transform: 'translateX(-50%)' }}><b className="figures text-lg">{format(sel.value)}</b> <span className="text-mist">{sel.full}</span></div>}
      </div>
      {note && <p className="mt-1 text-mist">{note}</p>}
    </figure>
  )
}
