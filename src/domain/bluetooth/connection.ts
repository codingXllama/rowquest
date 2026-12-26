export type ConnectionPhase = 'idle' | 'requesting' | 'connecting' | 'discovering' | 'streaming' | 'reconnecting' | 'failed'

export interface Connection { phase: ConnectionPhase; attempt: number; error: string | null }

export type ConnectionEvent =
  | { type: 'request' } | { type: 'cancelled' } | { type: 'picked' } | { type: 'linked' } | { type: 'subscribed' }
  | { type: 'tryAgain' } | { type: 'lost' } | { type: 'retryFailed' } | { type: 'error'; message: string } | { type: 'disconnect' }

export const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 8000]
/** Waits before the 2nd, 3rd and later tries of a first connection, which often fails while a machine wakes up. */
export const FIRST_TRY_DELAYS_MS = [800, 1500, 2500, 4000]
export const initialConnection: Connection = { phase: 'idle', attempt: 0, error: null }

/** The only place that decides connection state. Events that make no sense in a phase are ignored. */
export function connectionReducer(s: Connection, e: ConnectionEvent): Connection {
  const to = (phase: ConnectionPhase, attempt = 0, error: string | null = null): Connection => ({ phase, attempt, error })
  switch (e.type) {
    case 'disconnect': return initialConnection
    case 'request': return s.phase === 'idle' || s.phase === 'failed' ? to('requesting') : s
    case 'cancelled': return s.phase === 'requesting' ? to('idle') : s
    case 'picked': return s.phase === 'requesting' ? to('connecting') : s
    case 'linked': return s.phase === 'connecting' || s.phase === 'reconnecting' ? to('discovering', s.attempt) : s
    case 'tryAgain': return s.phase === 'connecting' || s.phase === 'discovering' ? to('connecting', s.attempt + 1) : s
    case 'subscribed': return s.phase === 'discovering' ? to('streaming') : s
    case 'lost': return s.phase === 'streaming' || s.phase === 'discovering' ? to('reconnecting', s.attempt) : s
    case 'retryFailed':
      if (s.phase !== 'reconnecting' && s.phase !== 'discovering') return s
      return s.attempt + 1 >= RETRY_DELAYS_MS.length
        ? to('failed', 0, 'The connection was lost and could not be restored. Check that the machine is on and nearby.')
        : to('reconnecting', s.attempt + 1)
    case 'error': return s.phase === 'idle' ? s : to('failed', 0, e.message)
  }
}
