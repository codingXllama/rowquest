import type { Difficulty, Weights } from '../domain/game/course'
import { WORLDS, type Time, type Weather } from './worlds'

export interface Mission {
  id: string
  worldId: string
  name: string
  goal: string
  minutes: number
  difficulty: Difficulty
  weights: Weights
  obstacles: boolean
  time: Time
  weather: Weather
}

const TEMPLATES = [
  { goal: 'Travel upstream and learn the water.', minutes: 4, difficulty: 'gentle', weights: { glint: 3, current: 1 }, obstacles: false, time: 'day' },
  { goal: 'Gather the lights along the way.', minutes: 5, difficulty: 'gentle', weights: { glint: 5, current: 1 }, obstacles: true, time: 'dawn' },
  { goal: 'Keep your strokes even through the gates.', minutes: 6, difficulty: 'steady', weights: { rhythm: 3, current: 2, glint: 1 }, obstacles: false, time: 'sunset' },
  { goal: 'The full crossing, a little of everything.', minutes: 8, difficulty: 'steady', weights: { glint: 2, current: 3, rhythm: 2 }, obstacles: true, time: 'night' },
] as const

const DETAILS: Record<string, { names: [string, string, string, string]; weather: [Weather, Weather, Weather, Weather] }> = {
  emerald: { names: ['First Water', 'The Miller’s Lights', 'Willow Bend', 'Night Ferry'], weather: ['clear', 'mist', 'clear', 'fireflies'] },
  oasis: { names: ['The Palm Road', 'Lanterns of the Well', 'Between the Dunes', 'Stars over the Courtyard'], weather: ['clear', 'dust', 'clear', 'fireflies'] },
  fjords: { names: ['Under the Wall', 'Fishing Village Dawn', 'Echo Reach', 'The Long Dark Fjord'], weather: ['clear', 'mist', 'rain', 'snow'] },
  'mountain-lake': { names: ['Blossom Shore', 'The Mirror Hour', 'Tea House Point', 'Moon on the Lake'], weather: ['petals', 'mist', 'petals', 'fireflies'] },
  tropics: { names: ['White Sand Channel', 'Lagoon Lights', 'Passing Shower', 'The Outer Reef'], weather: ['clear', 'clear', 'rain', 'fireflies'] },
  autumn: { names: ['Falling Leaves', 'Copper Morning', 'The Old Bridge', 'Harvest Moon'], weather: ['leaves', 'mist', 'leaves', 'leaves'] },
  arctic: { names: ['Edge of the Ice', 'Blue Hour Passage', 'Between Bergs', 'Expedition Lamp'], weather: ['clear', 'mist', 'snow', 'snow'] },
  future: { names: ['Canal One', 'Morning Commute', 'Tower Loop', 'City of Glass'], weather: ['clear', 'mist', 'rain', 'clear'] },
  canyon: { names: ['The Red Gate', 'Canyon Lights', 'Narrow Walls', 'Echoes by Starlight'], weather: ['clear', 'dust', 'clear', 'fireflies'] },
  golden: { names: ['Harbour Mouth', 'The Fishing Fleet', 'Cliff Road', 'Last Light Home'], weather: ['clear', 'mist', 'clear', 'fireflies'] },
}

export const MISSIONS: Mission[] = WORLDS.flatMap(w =>
  TEMPLATES.map((t, i) => ({ id: `${w.id}-${i + 1}`, worldId: w.id, name: DETAILS[w.id]!.names[i]!, weather: DETAILS[w.id]!.weather[i]!, ...t })))

export const missionsOf = (worldId: string) => MISSIONS.filter(m => m.worldId === worldId)
export const missionById = (id: string) => MISSIONS.find(m => m.id === id)
