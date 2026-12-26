import { DeltaMeter } from '../telemetry/hub'
import { METRICS, type Metric, type Readings, type Source } from '../telemetry/types'
import type { Sample, Total, Totals } from './types'

const AVERAGED = ['strokeRate', 'pace', 'power', 'heartRate'] as const

/** Turns live readings into one sample per active second, and totals that never mistake "missing" for zero. */
export class Recorder {
  readonly samples: Sample[] = []
  readonly sources: Partial<Record<Metric, Source>> = {}
  private distance = new DeltaMeter()
  private strokes = new DeltaMeter()
  private resistance: Total | null = null
  private nextAt = 0

  update(readings: Readings, activeTime: number, course: number, counting: boolean): void {
    this.distance.update(readings.distance?.value, counting)
    this.strokes.update(readings.strokeCount?.value, counting)
    if (!counting) return
    for (const m of METRICS) if (readings[m]) this.sources[m] = readings[m].source
    if (readings.resistance) this.resistance = { ...readings.resistance }
    if (activeTime < this.nextAt) return
    this.nextAt = Math.floor(activeTime) + 1
    const v = (m: Metric) => (readings[m] ? Math.round(readings[m].value * 10) / 10 : null)
    this.samples.push({
      t: Math.floor(activeTime), course: Math.round(course * 10) / 10,
      strokeRate: v('strokeRate'), pace: v('pace'), power: v('power'), heartRate: v('heartRate'),
      distance: readings.distance ? Math.round(this.distance.total * 10) / 10 : null,
    })
  }

  totals(): Totals {
    const count = (meter: DeltaMeter, m: Metric): Total | null =>
      this.sources[m] ? { value: Math.round(meter.total), source: this.sources[m] } : null
    const out: Totals = {
      distance: count(this.distance, 'distance'), strokes: count(this.strokes, 'strokeCount'),
      strokeRate: null, pace: null, power: null, heartRate: null, resistance: this.resistance,
    }
    for (const m of AVERAGED) {
      // A rate of zero means resting, which should not drag the rowing average down.
      const values = this.samples.map(s => s[m]).filter((x): x is number => x !== null && x > 0)
      if (values.length && this.sources[m]) {
        out[m] = { value: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10, source: this.sources[m] }
      }
    }
    return out
  }
}

/** Where an earlier session was on the course after the same active time. */
export function ghostDistance(samples: Sample[], t: number): number {
  if (!samples.length) return 0
  const i = samples.findIndex(s => s.t >= t)
  if (i < 0) return samples.at(-1)!.course
  const b = samples[i]!, a = samples[i - 1]
  if (!a) return b.t === 0 ? b.course : (b.course * t) / b.t
  return a.course + ((b.course - a.course) * (t - a.t)) / (b.t - a.t)
}
