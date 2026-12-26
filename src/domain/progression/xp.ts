import type { Tally } from '../game/engine'

export const MAX_LEVEL = 100
export const xpForNext = (level: number) => (level >= MAX_LEVEL ? 0 : 120 + 6 * (level - 1))

export interface LevelInfo { level: number; into: number; needed: number }
export function levelFor(xp: number): LevelInfo {
  let level = 1, rest = Math.max(0, Math.floor(xp))
  while (level < MAX_LEVEL && rest >= xpForNext(level)) rest -= xpForNext(level++)
  return { level, into: level === MAX_LEVEL ? 0 : rest, needed: xpForNext(level) }
}

export const XP_RULES = { perMinute: 10, sessionMinutes: 20, dailyMinutes: 45, skill: 100, checkpoint: 10, glint: 2, exploration: 80, firstMission: 100 }

export interface XpInput {
  activeSeconds: number
  /** Active seconds already rowed today, in earlier sessions. */
  todaySeconds: number
  accuracy: number | null
  /** Share of the course that was actually rowed, 0 to 1. Keeps a one-gate session from earning full skill XP. */
  covered: number
  tally: Tally
  firstCompletion: boolean
}
export interface XpAward { participation: number; skill: number; exploration: number; mission: number; total: number; restSuggested: boolean }

/** Rewards turning up, skill and exploring. Never effort, speed, calories or heart rate. */
export function awardXp(i: XpInput): XpAward {
  const left = Math.max(0, XP_RULES.dailyMinutes - i.todaySeconds / 60)
  const minutes = Math.min(i.activeSeconds / 60, XP_RULES.sessionMinutes, left)
  const participation = Math.round(minutes * XP_RULES.perMinute)
  const skill = Math.round((i.accuracy ?? 0) * Math.min(1, Math.max(0, i.covered)) * XP_RULES.skill)
  const exploration = Math.min(XP_RULES.exploration, i.tally.checkpoints * XP_RULES.checkpoint + i.tally.glints * XP_RULES.glint)
  const mission = i.firstCompletion ? XP_RULES.firstMission : 0
  return {
    participation, skill, exploration, mission, total: participation + skill + exploration + mission,
    restSuggested: (i.todaySeconds + i.activeSeconds) / 60 >= XP_RULES.dailyMinutes,
  }
}
