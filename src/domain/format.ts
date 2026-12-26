import type { Metric } from './telemetry/types'

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600)
  const mm = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`
}
export const metres = (m: number) => (m >= 10000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m).toLocaleString('en')} m`)

export const METRIC_LABELS: Record<Metric, { name: string; unit: string }> = {
  strokeRate: { name: 'Stroke rate', unit: 'spm' }, averageStrokeRate: { name: 'Average stroke rate', unit: 'spm' },
  strokeCount: { name: 'Strokes', unit: '' }, distance: { name: 'Distance', unit: 'm' },
  pace: { name: 'Pace', unit: '/500 m' }, averagePace: { name: 'Average pace', unit: '/500 m' },
  power: { name: 'Power', unit: 'W' }, averagePower: { name: 'Average power', unit: 'W' },
  resistance: { name: 'Resistance', unit: '' }, elapsedTime: { name: 'Machine time', unit: '' }, remainingTime: { name: 'Time remaining', unit: '' },
  heartRate: { name: 'Heart rate', unit: 'bpm' }, dragFactor: { name: 'Drag factor', unit: '' },
  driveTime: { name: 'Drive time', unit: 's' }, recoveryTime: { name: 'Return time', unit: 's' }, energy: { name: 'Energy', unit: 'kcal' },
}
export function formatMetric(metric: Metric, value: number): string {
  if (metric === 'pace' || metric === 'averagePace' || metric === 'elapsedTime' || metric === 'remainingTime') return clock(value)
  if (metric === 'driveTime' || metric === 'recoveryTime') return value.toFixed(2)
  if (metric === 'strokeRate' || metric === 'averageStrokeRate') return String(Math.round(value * 2) / 2)
  return Math.round(value).toLocaleString('en')
}
