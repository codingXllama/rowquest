import type { Difficulty, Weights } from '../domain/game/course'

export interface Skill {
  id: string
  name: string
  what: string
  minutes: number
  difficulty: Difficulty
  weights: Weights
  intervals?: boolean
  worldId: string
  tips?: string[]
}

export const SKILLS: Skill[] = [
  {
    id: 'first-strokes', name: 'First Strokes', what: 'A slow row with one technique tip at a time.', minutes: 5, difficulty: 'gentle', weights: { glint: 1 }, worldId: 'emerald',
    tips: [
      'Order of the drive: legs, then lean back a little, then arms.',
      'Order of the return: arms away, lean forward from the hips, then bend the knees.',
      'Take about twice as long to return as you do to push.',
      'Keep a loose grip and low shoulders. Let your back stay long.',
      'Push with your whole foot. If anything hurts, stop.',
      'Breathe out as you push and in as you return.',
    ],
  },
  { id: 'steady', name: 'Steady Hand', what: 'Hold one stroke rate inside each current.', minutes: 6, difficulty: 'gentle', weights: { current: 1 }, worldId: 'mountain-lake' },
  { id: 'even', name: 'Even Strokes', what: 'Make every stroke like the last one.', minutes: 6, difficulty: 'steady', weights: { rhythm: 1 }, worldId: 'fjords' },
  { id: 'pacing', name: 'Smooth Pacing', what: 'Keep the boat’s speed level through each gate. Any speed counts.', minutes: 6, difficulty: 'steady', weights: { pacing: 1 }, worldId: 'canyon' },
  { id: 'intervals', name: 'Easy and Easier', what: 'Alternate 45 seconds at each end of your comfort range.', minutes: 7, difficulty: 'steady', weights: { current: 1 }, intervals: true, worldId: 'tropics' },
  { id: 'explorer', name: 'Light Finder', what: 'Find as many lights as you can.', minutes: 6, difficulty: 'gentle', weights: { glint: 1 }, worldId: 'autumn' },
]
export const skillById = (id: string) => SKILLS.find(s => s.id === id)
