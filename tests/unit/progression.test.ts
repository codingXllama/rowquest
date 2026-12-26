import { describe, expect, it } from 'vitest'
import { COSMETICS } from '../../src/content/cosmetics'
import { MISSIONS, missionsOf } from '../../src/content/missions'
import { WORLDS } from '../../src/content/worlds'
import { ACHIEVEMENTS } from '../../src/domain/progression/achievements'
import { applySession, canVisit, createProfile, isMissionOpen, isWorldOpen } from '../../src/domain/progression/profile'
import { awardXp, levelFor, xpForNext } from '../../src/domain/progression/xp'
import { samplesToCsv, sessionsToCsv, sessionsToJson } from '../../src/domain/sessions/export'
import { ghostDistance, Recorder } from '../../src/domain/sessions/recorder'
import type { Session } from '../../src/domain/sessions/types'

const tally = { glints: 0, checkpoints: 0, currents: 0, rhythms: 0, bumps: 0, missed: 0 }
export const session = (over: Partial<Session> = {}): Session => ({
  id: 's1', profileId: 'p', startedAt: 1_700_000_000_000, mode: { kind: 'campaign', label: 'First Water', worldId: 'emerald', missionId: 'emerald-1', seed: 1, lanes: 3, minutes: 4 },
  device: 'Test', duration: 240, restTime: 0, completed: true,
  totals: { distance: { value: 600, source: 'measured' }, strokes: null, strokeRate: { value: 21, source: 'measured' }, pace: null, power: null, heartRate: null, resistance: null },
  sources: {}, samples: [], result: { score: 1000, accuracy: 0.9, stars: 3, bestFlow: 2, tally, xp: 300 }, notes: '', effort: null, recovery: null, ...over,
})

describe('levels', () => {
  it('runs from 1 to 100 and stops there', () => {
    let total = 0
    for (let l = 1; l < 100; l++) { expect(levelFor(total).level).toBe(l); total += xpForNext(l) }
    expect(total).toBe(40986)
    expect(levelFor(total)).toEqual({ level: 100, into: 0, needed: 0 })
    expect(levelFor(total * 10).level).toBe(100)
    expect(levelFor(total - 1).level).toBe(99)
    expect(levelFor(-5).level).toBe(1)
  })
})

describe('XP', () => {
  const base = { activeSeconds: 600, todaySeconds: 0, accuracy: 0.8, covered: 1, tally: { ...tally, checkpoints: 3, glints: 10 }, firstCompletion: false }
  it('adds participation, skill and exploration', () => {
    expect(awardXp(base)).toMatchObject({ participation: 100, skill: 80, exploration: 50, total: 230, restSuggested: false })
  })
  it('stops paying for long sessions and long days', () => {
    expect(awardXp({ ...base, activeSeconds: 7200 }).participation).toBe(200)
    expect(awardXp({ ...base, todaySeconds: 44 * 60 }).participation).toBe(10)
    const over = awardXp({ ...base, todaySeconds: 90 * 60 })
    expect(over.participation).toBe(0)
    expect(over.restSuggested).toBe(true)
    expect(over.skill).toBe(80)
  })
  it('pays for time rowed when a session ends early, in proportion', () => {
    expect(awardXp({ ...base, activeSeconds: 60, covered: 0.1 })).toMatchObject({ participation: 10, skill: 8 })
  })
})

describe('campaign', () => {
  const p = createProfile('p', 'A', '#fff', 0)
  it('has ten worlds, four missions each, unique ids', () => {
    expect(WORLDS).toHaveLength(10)
    for (const w of WORLDS) expect(missionsOf(w.id)).toHaveLength(4)
    expect(new Set(MISSIONS.map(m => m.id)).size).toBe(40)
    expect(new Set(MISSIONS.map(m => m.name)).size).toBe(40)
  })
  it('opens missions in order and the next world after two', () => {
    expect(isMissionOpen(p, 'emerald-1')).toBe(true)
    expect(isMissionOpen(p, 'emerald-2')).toBe(false)
    expect(isWorldOpen(p, 'oasis')).toBe(false)
    expect(canVisit(p, 'oasis')).toBe(true)
    expect(canVisit(p, 'golden')).toBe(false)
    const one = applySession(p, session(), [], 0).profile
    expect(isMissionOpen(one, 'emerald-2')).toBe(true)
    const s2 = session({ id: 's2', mode: { ...session().mode, missionId: 'emerald-2' } })
    const two = applySession(one, s2, [session()], 0)
    expect(two.rewards.worlds).toEqual(['oasis'])
  })
  it('keeps the checkpoint and the XP when a session ends early', () => {
    const s = session({ completed: false, result: { ...session().result, stars: 0, xp: 20 } })
    const { profile } = applySession(p, s, [], 0.5)
    expect(profile.xp).toBe(20)
    expect(profile.missions['emerald-1']).toEqual({ stars: 0, completions: 0, checkpoint: 0.5 })
    expect(applySession(profile, session(), [s], 0).profile.missions['emerald-1']).toEqual({ stars: 3, completions: 1, checkpoint: 0 })
  })
  it('never lowers stars or changes the old profile', () => {
    const three = applySession(p, session(), [], 0).profile
    const again = applySession(three, session({ id: 'x', result: { ...session().result, stars: 1 } }), [session()], 0).profile
    expect(again.missions['emerald-1']!.stars).toBe(3)
    expect(p.xp).toBe(0)
    expect(p.missions).toEqual({})
  })
  it('gives each badge once, and every unlock can be reached', () => {
    const a = applySession(p, session(), [], 0)
    expect(a.rewards.badges).toContain('launch')
    expect(applySession(a.profile, session({ id: 'b' }), [session()], 0).rewards.badges).not.toContain('launch')
    expect(new Set(ACHIEVEMENTS.map(x => x.id)).size).toBe(ACHIEVEMENTS.length)
    for (const c of COSMETICS) expect('level' in c.unlock ? c.unlock.level <= 100 : WORLDS.some(w => 'world' in c.unlock && w.id === c.unlock.world)).toBe(true)
  })
})

describe('recorder and export', () => {
  const m = (value: number) => ({ value, source: 'measured' as const })
  it('records gaps as null, ignores distance rowed while paused, survives a counter reset', () => {
    const r = new Recorder()
    r.update({ distance: m(100), strokeRate: m(20) }, 0, 0, true)
    r.update({ distance: m(110) }, 1.1, 10, true)
    r.update({ distance: m(500) }, 1.1, 10, false)
    r.update({ distance: m(5) }, 2.1, 12, true)
    r.update({ distance: m(9) }, 3.1, 16, true)
    expect(r.totals().distance).toEqual({ value: 14, source: 'measured' })
    expect(r.samples.map(s => s.strokeRate)).toEqual([20, null, null, null])
    expect(r.totals().heartRate).toBeNull()
    expect(r.totals().strokes).toBeNull()
  })
  it('places a ghost by active time', () => {
    const s = [0, 1, 2].map(t => ({ t, course: t * 3, strokeRate: null, pace: null, power: null, heartRate: null, distance: null }))
    expect(ghostDistance(s, 1.5)).toBeCloseTo(4.5)
    expect(ghostDistance(s, 99)).toBe(6)
    expect(ghostDistance([], 5)).toBe(0)
  })
  it('exports blanks for missing values, quotes text and defuses formulas', () => {
    const csv = sessionsToCsv([session({ notes: '=HYPERLINK("x"), nice' })])
    const [head, line] = csv.split('\r\n') as [string, string]
    expect(head).toContain('heartRate_bpm')
    expect(line).toContain(',,')
    expect(line).toContain(`"'=HYPERLINK(""x""), nice"`)
    expect(JSON.parse(sessionsToJson([session()], 0)).sessions[0].totals.heartRate).toBeNull()
    expect(samplesToCsv(session({ samples: [{ t: 0, course: 0, strokeRate: 20, pace: null, power: null, heartRate: null, distance: 1 }] }))).toContain('0,20,,,,1')
  })
})
