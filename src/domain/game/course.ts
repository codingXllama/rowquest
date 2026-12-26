import { laneBand, type Range } from './cadence'
import { random } from './random'

export type MomentKind = 'glint' | 'current' | 'rhythm' | 'checkpoint' | 'obstacle'
export type Difficulty = 'gentle' | 'steady' | 'lively'
export type Steering = 'cadence' | 'manual' | 'auto'

export interface Moment {
  id: number
  kind: MomentKind
  /** null means every lane. */
  lane: number | null
  start: number
  end: number
  cadence?: Range
  /** What a rhythm gate looks at. */
  measure?: 'stroke' | 'pace'
}

export type Weights = Partial<Record<'glint' | 'current' | 'rhythm' | 'pacing', number>>

export interface CourseSpec {
  seed: number
  lanes: number
  /** Comfortable speed in m/s. Distances are laid out in seconds at this speed. */
  cruise: number
  minutes: number
  difficulty: Difficulty
  steering: Steering
  comfort: Range
  obstacles: boolean
  weights: Weights
  /** Alternate the easiest and briskest lane in long, equal blocks. */
  intervals?: boolean
}

export const LEAD_SECONDS: Record<Difficulty, number> = { gentle: 16, steady: 12, lively: 9 }
export const CHECKPOINT_SECONDS = 75

/** Lays out moments between two distances. Deterministic for a given spec and start. */
export function layCourse(spec: CourseSpec, from: number, to: number, firstId = 0): Moment[] {
  const rnd = random(spec.seed + Math.round(from))
  const sec = spec.cruise
  const lead = LEAD_SECONDS[spec.difficulty] * sec
  const out: Moment[] = []
  let id = firstId
  let lane = Math.floor(spec.lanes / 2)
  const add = (m: Omit<Moment, 'id'>) => out.push({ id: id++, ...m })
  const scored = Object.entries(spec.weights).filter(([, w]) => w > 0) as [keyof Weights, number][]
  const total = scored.reduce((a, [, w]) => a + w, 0)

  let at = from + 12 * sec
  let nextCheckpoint = from + CHECKPOINT_SECONDS * sec
  let turn = 0
  while (at < to - 8 * sec) {
    if (at >= nextCheckpoint && nextCheckpoint < to - 20 * sec) {
      add({ kind: 'checkpoint', lane: null, start: at, end: at })
      nextCheckpoint = at + CHECKPOINT_SECONDS * sec
      at += 5 * sec
      continue
    }
    if (total === 0) { at += 10 * sec; continue }

    let pick = rnd() * total
    const kind = scored.find(([, w]) => (pick -= w) < 0)?.[0] ?? scored[0]![0]
    const previous = lane
    // Gates span every lane, so the lane only moves for moments that have one.
    if (kind === 'rhythm' || kind === 'pacing') { /* keep the lane */ }
    else if (spec.intervals) lane = turn++ % 2 ? spec.lanes - 1 : 0
    else {
      const reach = spec.steering === 'manual' && spec.difficulty === 'lively' ? 2 : 1
      const options = Array.from({ length: spec.lanes }, (_, i) => i).filter(i => i !== lane && Math.abs(i - lane) <= reach)
      if (rnd() < 0.8) lane = options[Math.floor(rnd() * options.length)]!
    }

    const start = at
    if (kind === 'glint') {
      const room = Math.floor((to - 4 * sec - at) / (2.5 * sec)) + 1
      const count = Math.max(1, Math.min(room, 3 + Math.floor(rnd() * 3)))
      for (let i = 0; i < count; i++) add({ kind: 'glint', lane, start: at + i * 2.5 * sec, end: at + i * 2.5 * sec })
      at += (count - 1) * 2.5 * sec
    } else {
      const seconds = spec.intervals ? 45 : kind === 'current' ? 14 + rnd() * 10 : 22 + rnd() * 10
      const end = Math.min(at + seconds * sec, to - 4 * sec)
      if (kind === 'current') add({ kind, lane, start: at, end, cadence: currentBand(spec, lane, rnd) })
      else add({ kind: 'rhythm', lane: null, start: at, end, measure: kind === 'pacing' ? 'pace' : 'stroke' })
      at = end
    }
    if (spec.obstacles && previous !== lane && rnd() < 0.6) {
      add({ kind: 'obstacle', lane: previous, start: start + 2 * sec, end: start + 2 * sec })
    }
    at += lead
  }
  return out.sort((a, b) => a.start - b.start)
}

/** Steering by stroke rate ties the band to the lane. Otherwise the band is a comfortable part of the range. */
function currentBand(spec: CourseSpec, lane: number, rnd: () => number): Range {
  if (spec.steering === 'cadence') return laneBand(lane, spec.lanes, spec.comfort)
  const width = Math.max(4, (spec.comfort.high - spec.comfort.low) / 2)
  const low = spec.comfort.low + rnd() * Math.max(0, spec.comfort.high - spec.comfort.low - width)
  return { low, high: Math.min(spec.comfort.high, low + width) }
}
