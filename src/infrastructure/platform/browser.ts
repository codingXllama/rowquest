import type { Clock, Platform } from '../../application/ports'

/** Real time, optionally sped up. Tests use the speed-up; play never does. */
export function browserClock(scale = 1): Clock {
  return {
    now: () => performance.now() * scale,
    after(ms, run) { const id = setTimeout(run, ms / scale); return () => clearTimeout(id) },
  }
}

/** Present only when RowQuest is hosted as a claude.ai artifact, where ordinary downloads are refused. */
interface HostDownloads { save(file: { filename: string; data: string }): Promise<unknown> }
interface Host { use(name: 'downloads'): Promise<HostDownloads | null> }

export function browserPlatform(): Platform {
  let hosted: HostDownloads | null = null
  void (window as { claude?: Host }).claude?.use('downloads').then(d => { hosted = d }).catch(() => undefined)
  let wanted = false
  let lock: WakeLockSentinel | null = null
  const acquire = async () => {
    if (!wanted || lock || !('wakeLock' in navigator)) return
    try {
      lock = await navigator.wakeLock.request('screen')
      lock.addEventListener('release', () => { lock = null })
      if (!wanted) await lock?.release()
    } catch { /* Low battery or unsupported: the screen may dim, play continues. */ }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void acquire() })
  return {
    keepAwake(on) { wanted = on; if (on) void acquire(); else void lock?.release() },
    saveFile(name, type, text) {
      if (hosted) { hosted.save({ filename: name, data: text }).catch(() => undefined); return true }
      const url = URL.createObjectURL(new Blob([text], { type }))
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
      return true
    },
    async copy(text) { try { await navigator.clipboard.writeText(text); return true } catch { return false } },
    newId: () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`),
    newSeed: () => Math.floor(Math.random() * 1e9),
  }
}
