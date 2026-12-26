/** Where a value came from. Absence of a reading means "unavailable", never zero. */
export type Source = 'measured' | 'estimated' | 'simulated'

export const METRICS = [
  'strokeRate', 'averageStrokeRate', 'strokeCount', 'distance', 'pace', 'averagePace',
  'power', 'averagePower', 'resistance', 'elapsedTime', 'remainingTime', 'heartRate',
  'dragFactor', 'driveTime', 'recoveryTime', 'energy',
] as const
export type Metric = (typeof METRICS)[number]

/** Values decoded from one notification. Units: spm, m, s/500 m, W, s, bpm. */
export type Frame = Partial<Record<Metric, number>>

export interface Reading { value: number; source: Source }
export type Readings = Partial<Record<Metric, Reading>>

/** Values that describe this instant and go stale when the machine falls silent. */
export const LIVE_METRICS: readonly Metric[] = ['strokeRate', 'pace', 'power', 'heartRate', 'driveTime', 'recoveryTime']
