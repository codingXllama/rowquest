import { createContext, useContext, useSyncExternalStore } from 'react'
import { useStore } from 'zustand'
import type { App, AppState } from '../application/app'
import type { DeviceState } from '../application/deviceConnection'

export const AppContext = createContext<App | null>(null)
export function useApp(): App {
  const app = useContext(AppContext)
  if (!app) throw new Error('App is missing')
  return app
}
export const useAppState = <T,>(select: (s: AppState) => T): T => useStore(useApp().store, select)
export function useProfile() {
  const id = useAppState(s => s.settings.activeProfileId), list = useAppState(s => s.profiles)
  return list.find(p => p.id === id) ?? list[0] ?? null
}
export const useRower = <T,>(select: (s: DeviceState) => T): T => useStore(useApp().rower.store, select)
export const useHeart = <T,>(select: (s: DeviceState) => T): T => useStore(useApp().heart.store, select)

const subscribeHash = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }
/** The current screen, kept in the address so that Back works. */
export const useRoute = () => useSyncExternalStore(subscribeHash, () => window.location.hash.slice(1) || 'menu')
export const go = (route: string) => { window.location.hash = route }

const motionQuery = '(prefers-reduced-motion: reduce)'
const subscribeMotion = (f: () => void) => { const q = window.matchMedia(motionQuery); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }
export function useReducedMotion(): boolean {
  const system = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches)
  const choice = useAppState(s => s.settings.access.motion)
  return choice === 'system' ? system : choice === 'reduced'
}
