import type { Session } from './types'

export function sessionsToJson(sessions: Session[], exportedAt: number): string {
  return JSON.stringify({ app: 'RowQuest', format: 1, exportedAt: new Date(exportedAt).toISOString(), sessions }, null, 2)
}

/** Quotes a cell, and defuses text that a spreadsheet would run as a formula. */
function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ''
  let text = String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
const table = (rows: (string | number | null | undefined)[][]) => rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n'

export function sessionsToCsv(sessions: Session[]): string {
  const totals = ['distance', 'strokes', 'strokeRate', 'pace', 'power', 'heartRate', 'resistance'] as const
  const units = ['m', '', 'spm', 's_per_500m', 'w', 'bpm', '']
  return table([
    ['id', 'started_at', 'mode', 'name', 'device', 'active_seconds', 'completed',
      ...totals.flatMap((t, i) => [units[i] ? `${t}_${units[i]}` : t, `${t}_source`]), 'score', 'accuracy', 'xp', 'effort', 'recovery', 'notes'],
    ...sessions.map(s => [
      s.id, new Date(s.startedAt).toISOString(), s.mode.kind, s.mode.label, s.device, Math.round(s.duration), s.completed ? 'yes' : 'no',
      ...totals.flatMap(t => [s.totals[t]?.value, s.totals[t]?.source]), s.result.score, s.result.accuracy === null ? null : Math.round(s.result.accuracy * 1000) / 1000,
      s.result.xp, s.effort, s.recovery, s.notes,
    ]),
  ])
}

export function samplesToCsv(session: Session): string {
  return table([
    ['second', 'stroke_rate_spm', 'pace_s_per_500m', 'power_w', 'heart_rate_bpm', 'distance_m'],
    ...session.samples.map(s => [s.t, s.strokeRate, s.pace, s.power, s.heartRate, s.distance]),
  ])
}
