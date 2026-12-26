import { clamp } from './random'

export interface Range { low: number; high: number }
export type LaneCount = 3 | 5

export const CADENCE_LIMITS = { min: 14, max: 34, minWidth: 4 }
const MIN_BAND = 2
const HYSTERESIS = 0.6

export function normaliseComfort(r: Range): Range {
  const low = clamp(Math.round(r.low), CADENCE_LIMITS.min, CADENCE_LIMITS.max - CADENCE_LIMITS.minWidth)
  return { low, high: clamp(Math.round(r.high), low + CADENCE_LIMITS.minWidth, CADENCE_LIMITS.max) }
}

/** Five narrow bands are impossible to hold, so stroke-rate steering falls back to three lanes. */
export const lanesForSteering = (lanes: LaneCount, byCadence: boolean, comfort: Range): LaneCount =>
  byCadence && (comfort.high - comfort.low) / lanes < MIN_BAND ? 3 : lanes

/** The range for stroke-rate steering once the player's own rhythm is known: their usual rate is the middle lane. */
export function comfortAround(usual: number): Range {
  const centre = clamp(Math.round(usual), CADENCE_LIMITS.min + 5, CADENCE_LIMITS.max - 5)
  return { low: centre - 5, high: centre + 5 }
}

export function laneBand(lane: number, lanes: number, comfort: Range): Range {
  const width = (comfort.high - comfort.low) / lanes
  return { low: comfort.low + lane * width, high: comfort.low + (lane + 1) * width }
}

/** Lane chosen by stroke rate. The current lane is kept until the rate is clearly outside its band. */
export function laneForCadence(rate: number, current: number, lanes: number, comfort: Range): number {
  const band = laneBand(current, lanes, comfort)
  if (rate >= band.low - HYSTERESIS && rate <= band.high + HYSTERESIS) return current
  const width = (comfort.high - comfort.low) / lanes
  return clamp(Math.floor((rate - comfort.low) / width), 0, lanes - 1)
}

export const inBand = (rate: number, band: Range, tolerance = 1) => rate >= band.low - tolerance && rate <= band.high + tolerance

export function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length)
}
