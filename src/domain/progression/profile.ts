import { COSMETICS, DEFAULT_BOAT, type Boat, type Cosmetic } from '../../content/cosmetics'
import { MISSIONS, missionsOf } from '../../content/missions'
import { WORLDS } from '../../content/worlds'
import type { Range } from '../game/cadence'
import type { Session } from '../sessions/types'
import { ACHIEVEMENTS } from './achievements'
import { levelFor } from './xp'

export interface MissionProgress { stars: number; completions: number; checkpoint: number }
export interface Profile {
  id: string
  name: string
  color: string
  createdAt: number
  comfort: Range
  /** Comfortable pace in s / 500 m. Course length follows it. */
  comfortPace: number
  showRecords: boolean
  xp: number
  missions: Record<string, MissionProgress>
  badges: Record<string, number>
  visited: string[]
  boat: Boat
}

export const createProfile = (id: string, name: string, color: string, now: number): Profile => ({
  id, name, color, createdAt: now, comfort: { low: 18, high: 26 }, comfortPace: 180, showRecords: true,
  xp: 0, missions: {}, badges: {}, visited: [], boat: { ...DEFAULT_BOAT },
})

export const MISSIONS_TO_OPEN_NEXT = 2
export const completedIn = (p: Profile, worldId: string) => missionsOf(worldId).filter(m => (p.missions[m.id]?.completions ?? 0) > 0).length

export function isWorldOpen(p: Profile, worldId: string): boolean {
  const i = WORLDS.findIndex(w => w.id === worldId)
  return i === 0 || (i > 0 && completedIn(p, WORLDS[i - 1]!.id) >= MISSIONS_TO_OPEN_NEXT)
}
/** Outside the campaign, three worlds are open from the start and the rest follow the campaign. */
export const canVisit = (p: Profile, worldId: string) => WORLDS.findIndex(w => w.id === worldId) < 3 || isWorldOpen(p, worldId)

export function isMissionOpen(p: Profile, missionId: string): boolean {
  const m = MISSIONS.find(x => x.id === missionId)
  if (!m || !isWorldOpen(p, m.worldId)) return false
  const siblings = missionsOf(m.worldId), i = siblings.indexOf(m)
  return i === 0 || (p.missions[siblings[i - 1]!.id]?.completions ?? 0) > 0
}

export function isUnlocked(p: Profile, c: Cosmetic): boolean {
  return 'level' in c.unlock ? levelFor(p.xp).level >= c.unlock.level : completedIn(p, c.unlock.world) >= 4
}

export interface Rewards { levelBefore: number; levelAfter: number; badges: string[]; cosmetics: string[]; worlds: string[] }

/** Applies a finished or stopped session to a profile. Returns a new profile and what is new. */
export function applySession(p: Profile, s: Session, history: Session[], checkpoint: number): { profile: Profile; rewards: Rewards } {
  const next: Profile = { ...p, xp: p.xp + s.result.xp, missions: { ...p.missions }, badges: { ...p.badges } }
  next.visited = p.visited.includes(s.mode.worldId) ? p.visited : [...p.visited, s.mode.worldId]
  const id = s.mode.missionId
  if (id) {
    const old = p.missions[id] ?? { stars: 0, completions: 0, checkpoint: 0 }
    next.missions[id] = s.completed
      ? { stars: Math.max(old.stars, s.result.stars), completions: old.completions + 1, checkpoint: 0 }
      : { ...old, checkpoint: Math.max(old.checkpoint, checkpoint) }
  }
  const all = [...history.filter(h => h.id !== s.id), s]
  const badges = ACHIEVEMENTS.filter(a => !next.badges[a.id] && a.earned({ profile: next, session: s, all })).map(a => a.id)
  for (const b of badges) next.badges[b] = s.startedAt
  return {
    profile: next,
    rewards: {
      levelBefore: levelFor(p.xp).level, levelAfter: levelFor(next.xp).level, badges,
      cosmetics: COSMETICS.filter(c => !isUnlocked(p, c) && isUnlocked(next, c)).map(c => c.id),
      worlds: WORLDS.filter(w => !isWorldOpen(p, w.id) && isWorldOpen(next, w.id)).map(w => w.id),
    },
  }
}
