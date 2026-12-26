import { LIVE_METRICS, METRICS, type Frame, type Metric, type Readings, type Source } from './types'

const STALE_MS = 6000
const IDLE_MS = 7000
const WINDOW_MS = 10000
/** How long a machine must report zero strokes a minute before it counts as resting. */
const ZERO_MS = 1500

interface Stored { value: number; source: Source; at: number }
interface Point { at: number; value: number }

export const speedFromPace = (pace: number) => 500 / pace
export const paceFromSpeed = (speed: number) => 500 / speed
/** Concept2's published relation between pace and power. */
export const powerFromPace = (pace: number) => 2.8 / (pace / 500) ** 3

/** Merges partial frames from several devices, expires old values and fills gaps with labelled estimates. */
export class TelemetryHub {
  private stored = new Map<Metric, Stored>()
  private strokes: Point[] = []
  private distances: Point[] = []
  private lastProgressAt = -Infinity
  private lastFrameAt = -Infinity
  private zeroSince: number | null = null
  private integrated = 0
  private integratedAt: number | null = null

  push(frame: Frame, source: Source, at: number): void {
    if (METRICS.some(m => m !== 'heartRate' && frame[m] !== undefined)) this.lastFrameAt = at
    if (frame.strokeCount !== undefined && this.track(this.strokes, frame.strokeCount, at)) this.lastProgressAt = at
    if (frame.distance !== undefined && this.track(this.distances, frame.distance, at)) this.lastProgressAt = at
    if (frame.strokeCount === undefined && frame.distance === undefined && !this.stored.has('strokeCount') && !this.stored.has('distance')
      && (frame.strokeRate ?? 0) > 0) this.lastProgressAt = at
    if (frame.strokeRate === 0) this.zeroSince ??= at
    else if (frame.strokeRate !== undefined) this.zeroSince = null
    // A first packet cannot show movement yet, so a live stroke rate is believed until the idle time has passed.
    if (this.lastProgressAt === -Infinity && (frame.strokeRate ?? 0) > 0) this.lastProgressAt = at
    for (const metric of METRICS) {
      const value = frame[metric]
      if (value !== undefined && Number.isFinite(value)) this.stored.set(metric, { value, source, at })
    }
    this.integrate(at)
  }

  /** Records a change in a counter. Returns true when it moved forward. */
  private track(points: Point[], value: number, at: number): boolean {
    const last = points.at(-1)
    if (last && value < last.value) points.length = 0 // the machine was reset
    const moved = last !== undefined && value > last.value
    if (!last || value !== last.value) points.push({ at, value })
    while (points.length > 2 && points[0]!.at < at - WINDOW_MS) points.shift()
    return moved
  }

  private integrate(at: number): void {
    const pace = this.stored.get('pace')
    if (this.integratedAt !== null && pace && pace.value > 0 && this.isRowing(at)) {
      this.integrated += speedFromPace(pace.value) * Math.min(3, (at - this.integratedAt) / 1000)
    }
    this.integratedAt = at
  }

  isRowing(now: number): boolean {
    if (this.zeroSince !== null && now - this.zeroSince >= ZERO_MS && this.lastProgressAt <= this.zeroSince) return false
    return now - this.lastProgressAt < IDLE_MS && now - this.lastFrameAt < STALE_MS
  }

  /** Milliseconds since the rower last sent anything, or null if it never has. */
  silence(now: number): number | null {
    return this.lastFrameAt === -Infinity ? null : now - this.lastFrameAt
  }

  read(now: number): Readings {
    const out: Readings = {}
    for (const [metric, s] of this.stored) {
      if (LIVE_METRICS.includes(metric) && now - s.at > STALE_MS) continue
      out[metric] = { value: s.value, source: s.source }
    }
    const rowing = this.isRowing(now)
    if (!rowing && this.stored.has('strokeRate') && out.strokeRate) out.strokeRate = { ...out.strokeRate, value: 0 }
    if (!rowing) { delete out.pace; delete out.power; return this.withDistance(out) }

    if (!out.strokeRate) {
      const rate = this.slope(this.strokes, now)
      if (rate !== null) out.strokeRate = { value: Math.round(rate * 60 * 2) / 2, source: 'estimated' }
    }
    if (!out.pace) {
      const speed = this.slope(this.distances, now)
      if (speed !== null && speed > 0.3) out.pace = { value: paceFromSpeed(speed), source: 'estimated' }
    }
    if (!out.power && out.pace && out.pace.value > 0) {
      out.power = { value: Math.round(powerFromPace(out.pace.value)), source: 'estimated' }
    }
    return this.withDistance(out)
  }

  private withDistance(out: Readings): Readings {
    if (!out.distance && this.integrated > 0) out.distance = { value: this.integrated, source: 'estimated' }
    return out
  }

  private slope(points: Point[], now: number): number | null {
    const recent = points.filter(p => now - p.at <= WINDOW_MS)
    const a = recent[0], b = recent.at(-1)
    if (!a || !b || b.at - a.at < 1500) return null
    return ((b.value - a.value) / (b.at - a.at)) * 1000
  }

  reset(): void {
    this.stored.clear()
    this.strokes = []
    this.distances = []
    this.lastProgressAt = this.lastFrameAt = -Infinity
    this.integrated = 0
    this.integratedAt = null
    this.zeroSince = null
  }
}

/** Speed for the virtual boat in m/s. This drives the game only and is never shown as a measurement. */
export function boatSpeed(r: Readings, rowing: boolean): number {
  if (!rowing) return 0
  if (r.pace && r.pace.value > 0) return Math.min(7, speedFromPace(r.pace.value))
  if (r.power && r.power.value > 0) return Math.min(7, Math.cbrt(r.power.value / 2.8))
  if (r.strokeRate) return Math.min(5, r.strokeRate.value * 0.11)
  return 0
}

/** Adds up a counter that may reset or keep running while the game is paused. */
export class DeltaMeter {
  private last: number | null = null
  total = 0
  update(value: number | undefined, counting: boolean): void {
    if (value === undefined) return
    if (this.last !== null && counting && value > this.last) this.total += value - this.last
    this.last = value
  }
}
