import type { Session } from '../../src/domain/sessions/types'

export const tally = { glints: 0, checkpoints: 0, currents: 0, rhythms: 0, bumps: 0, missed: 0 }
export const session = (over: Partial<Session> = {}): Session => ({
  id: 's1', profileId: 'p', startedAt: 1_700_000_000_000, mode: { kind: 'campaign', label: 'First Water', worldId: 'emerald', missionId: 'emerald-1', seed: 1, lanes: 3, minutes: 4 },
  device: 'Test', duration: 240, restTime: 0, completed: true,
  totals: { distance: { value: 600, source: 'measured' }, strokes: null, strokeRate: { value: 21, source: 'measured' }, pace: null, power: null, heartRate: null, resistance: null },
  sources: {}, samples: [], result: { score: 1000, accuracy: 0.9, stars: 3, bestFlow: 2, tally, xp: 300 }, notes: '', effort: null, recovery: null, ...over,
})
