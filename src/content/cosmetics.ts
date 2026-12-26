export type Slot = 'hull' | 'paint' | 'wake' | 'pennant'
/** How an item is earned. No item says anything about speed, power or calories. */
export type Unlock = { level: number } | { world: string }
export interface Cosmetic { id: string; slot: Slot; name: string; unlock: Unlock; color?: string; trim?: string }

export const COSMETICS: Cosmetic[] = [
  { id: 'hull-skiff', slot: 'hull', name: 'River Skiff', unlock: { level: 1 } },
  { id: 'hull-shell', slot: 'hull', name: 'Racing Shell', unlock: { level: 5 } },
  { id: 'hull-dhow', slot: 'hull', name: 'Little Dhow', unlock: { world: 'oasis' } },
  { id: 'hull-faering', slot: 'hull', name: 'Fjord Boat', unlock: { world: 'fjords' } },
  { id: 'hull-glider', slot: 'hull', name: 'Glass Glider', unlock: { world: 'future' } },
  { id: 'paint-oak', slot: 'paint', name: 'Oak', unlock: { level: 1 }, color: '#a4673a', trim: '#f0dfbd' },
  { id: 'paint-sea', slot: 'paint', name: 'Sea Blue', unlock: { level: 2 }, color: '#1f6f9c', trim: '#f4f7f2' },
  { id: 'paint-saffron', slot: 'paint', name: 'Saffron', unlock: { level: 4 }, color: '#e8a02c', trim: '#3f2a18' },
  { id: 'paint-pearl', slot: 'paint', name: 'Pearl', unlock: { level: 8 }, color: '#eef0ea', trim: '#c49a4a' },
  { id: 'paint-coral', slot: 'paint', name: 'Coral', unlock: { world: 'tropics' }, color: '#ec6a56', trim: '#fff2dc' },
  { id: 'paint-ice', slot: 'paint', name: 'Glacier', unlock: { world: 'arctic' }, color: '#8fd3e6', trim: '#ffffff' },
  { id: 'paint-maple', slot: 'paint', name: 'Maple', unlock: { world: 'autumn' }, color: '#a93b26', trim: '#f3c56b' },
  { id: 'paint-night', slot: 'paint', name: 'Night Sky', unlock: { level: 25 }, color: '#20264f', trim: '#e6c86a' },
  { id: 'paint-emerald', slot: 'paint', name: 'Emerald', unlock: { level: 50 }, color: '#0f7a55', trim: '#f2d98b' },
  { id: 'paint-gold', slot: 'paint', name: 'Hundredth Level', unlock: { level: 100 }, color: '#d9ac3c', trim: '#fff7dd' },
  { id: 'wake-foam', slot: 'wake', name: 'White Foam', unlock: { level: 1 }, color: '#ffffff' },
  { id: 'wake-glow', slot: 'wake', name: 'Lantern Glow', unlock: { level: 10 }, color: '#ffd98a' },
  { id: 'wake-aqua', slot: 'wake', name: 'Lagoon', unlock: { world: 'emerald' }, color: '#8ff5e2' },
  { id: 'wake-rose', slot: 'wake', name: 'Blossom', unlock: { world: 'mountain-lake' }, color: '#ffc4d6' },
  { id: 'pennant-none', slot: 'pennant', name: 'No pennant', unlock: { level: 1 } },
  { id: 'pennant-red', slot: 'pennant', name: 'Canyon Red', unlock: { world: 'canyon' }, color: '#d1452f' },
  { id: 'pennant-green', slot: 'pennant', name: 'River Green', unlock: { level: 6 }, color: '#2f9a5c' },
  { id: 'pennant-gold', slot: 'pennant', name: 'Golden Coast', unlock: { world: 'golden' }, color: '#f2b93b' },
]
export type Boat = Record<Slot, string>
export const DEFAULT_BOAT: Boat = { hull: 'hull-skiff', paint: 'paint-oak', wake: 'wake-foam', pennant: 'pennant-none' }
export const cosmeticById = (id: string) => COSMETICS.find(c => c.id === id)
