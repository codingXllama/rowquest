import { powerFromPace } from './hub'
import type { Frame } from './types'

export type SimStyle = 'steady' | 'natural' | 'tap'
export interface SimControls {
  rowing: boolean
  style: SimStyle
  rate: number
  sends: { strokeRate: boolean; power: boolean; heartRate: boolean; resistance: boolean }
}
export const defaultSimControls = (): SimControls => ({
  rowing: false, style: 'natural', rate: 22, sends: { strokeRate: true, power: true, heartRate: true, resistance: true },
})

/** A plausible rower for demos and tests. Everything it produces is labelled "simulated". */
export class SimulatedRower {
  controls = defaultSimControls()
  /** Speed at 22 strokes a minute, m/s. */
  cruise = 500 / 180
  private time = 0
  private elapsed = 0
  private distance = 0
  private stroke = 0
  private strokes = 0
  private rate = 0
  private speed = 0
  private heart = 72
  private taps: number[] = []

  tap(): void {
    if (this.taps.length && this.time - this.taps.at(-1)! < 0.8) return
    this.taps = [...this.taps, this.time].slice(-4)
    this.strokes++
  }

  step(dt: number): void {
    this.time += dt
    const c = this.controls
    let target = 0
    if (c.style === 'tap') {
      const first = this.taps[0], last = this.taps.at(-1)
      if (first !== undefined && last !== undefined && this.time - last < 5) {
        target = this.taps.length > 1 ? (60 * (this.taps.length - 1)) / (last - first) : 18
      }
      this.rate = target
    } else {
      if (c.rowing) target = c.rate + (c.style === 'natural' ? 0.7 * Math.sin(this.time / 7) + 0.4 * Math.sin(this.time / 2.3) : 0)
      this.rate += (target - this.rate) * Math.min(1, dt / 1.5)
      if (!c.rowing && this.rate < 2) this.rate = 0
      this.stroke += (this.rate / 60) * dt
      while (this.stroke >= 1) { this.stroke--; this.strokes++ }
    }
    const wanted = this.rate > 5 ? this.cruise * (this.rate / 22) ** 0.6 : 0
    this.speed += (wanted - this.speed) * Math.min(1, dt / 2)
    if (this.speed < 0.15 && wanted === 0) this.speed = 0
    this.distance += this.speed * dt
    if (this.speed > 0) this.elapsed += dt
    this.heart += ((this.rate > 5 ? 95 + this.rate * 1.2 : 74) - this.heart) * Math.min(1, dt / 40)
  }

  frame(): Frame {
    const { sends } = this.controls
    const pace = this.speed > 0.3 ? 500 / this.speed : 0
    const f: Frame = { distance: Math.floor(this.distance), pace, elapsedTime: Math.floor(this.elapsed) }
    if (sends.strokeRate) { f.strokeRate = Math.round(this.rate * 2) / 2; f.strokeCount = this.strokes }
    if (sends.power) f.power = pace ? Math.round(powerFromPace(pace)) : 0
    if (sends.resistance) f.resistance = 4
    if (sends.heartRate) f.heartRate = Math.round(this.heart)
    return f
  }
}
