import type { Difficulty, Steering } from '../domain/game/course'

export const SOUNDS = ['water', 'splashes', 'birds', 'wind', 'rain', 'waves', 'forest', 'rush', 'interface'] as const
export type SoundId = (typeof SOUNDS)[number]
export type CoachStyle = 'off' | 'short' | 'full'
export interface AudioSettings { silent: boolean; volume: number; coach: CoachStyle; voice: string | null; on: Record<SoundId, boolean> }

export interface Settings {
  activeProfileId: string | null
  audio: AudioSettings
  access: { motion: 'system' | 'reduced' | 'full'; textScale: number; highContrast: boolean; shapes: boolean }
  play: { steering: Steering; difficulty: Difficulty; lanes: 3 | 5; obstacles: boolean; minutes: number; pacer: boolean; reminderMinutes: number; graphics: 'auto' | 'high' | 'low'; look: 'natural' | 'neon' }
  device: { showAll: boolean; lastRower: string | null }
}

export const defaultSettings = (): Settings => ({
  activeProfileId: null,
  audio: { silent: false, volume: 0.6, coach: 'full', voice: null, on: { water: true, splashes: true, birds: true, wind: true, rain: true, waves: true, forest: true, rush: true, interface: true } },
  access: { motion: 'system', textScale: 1, highContrast: false, shapes: true },
  play: { steering: 'cadence', difficulty: 'gentle', lanes: 3, obstacles: true, minutes: 5, pacer: true, reminderMinutes: 0, graphics: 'auto', look: 'natural' },
  device: { showAll: false, lastRower: null },
})

/** Fills in settings added since the player's copy was saved. */
export function upgradeSettings(old: Partial<Settings> | null): Settings {
  const d = defaultSettings()
  if (!old) return d
  return {
    activeProfileId: old.activeProfileId ?? null,
    audio: { ...d.audio, ...old.audio, on: { ...d.audio.on, ...old.audio?.on } },
    access: { ...d.access, ...old.access },
    play: { ...d.play, ...old.play },
    device: { ...d.device, ...old.device },
  }
}
