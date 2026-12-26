import { deleteDB, openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Draft, Repository } from '../../application/ports'
import type { Settings } from '../../application/settings'
import type { Profile } from '../../domain/progression/profile'
import type { Session } from '../../domain/sessions/types'

interface Schema extends DBSchema {
  kv: { key: string; value: unknown }
  profiles: { key: string; value: Profile }
  sessions: { key: string; value: Session; indexes: { byProfile: string } }
}
const NAME = 'rowquest'

export class IndexedDbRepository implements Repository {
  private db: Promise<IDBPDatabase<Schema>> | null = null
  private open() {
    this.db ??= openDB<Schema>(NAME, 1, {
      upgrade(db) {
        db.createObjectStore('kv')
        db.createObjectStore('profiles', { keyPath: 'id' })
        db.createObjectStore('sessions', { keyPath: 'id' }).createIndex('byProfile', 'profileId')
      },
      // Another tab wants to delete or upgrade the database: let go, and reopen when next needed.
      blocking: (_old, _next, event) => { (event.target as IDBDatabase).close(); this.db = null },
      terminated: () => { this.db = null },
    })
    return this.db
  }
  async load() {
    const db = await this.open()
    return { settings: ((await db.get('kv', 'settings')) as Settings | undefined) ?? null, profiles: await db.getAll('profiles') }
  }
  async saveSettings(s: Settings) { await (await this.open()).put('kv', s, 'settings') }
  async saveProfile(p: Profile) { await (await this.open()).put('profiles', p) }
  async deleteProfile(id: string) {
    const tx = (await this.open()).transaction(['profiles', 'sessions'], 'readwrite')
    const sessions = tx.objectStore('sessions')
    for (const key of await sessions.index('byProfile').getAllKeys(id)) await sessions.delete(key)
    await tx.objectStore('profiles').delete(id)
    await tx.done
  }
  async sessions(profileId: string) {
    const list = await (await this.open()).getAllFromIndex('sessions', 'byProfile', profileId)
    return list.sort((a, b) => b.startedAt - a.startedAt)
  }
  async saveSession(s: Session) { await (await this.open()).put('sessions', s) }
  async deleteSession(id: string) { await (await this.open()).delete('sessions', id) }
  async draft() { return ((await (await this.open()).get('kv', 'draft')) as Draft | undefined) ?? null }
  async saveDraft(d: Draft | null) {
    const db = await this.open()
    if (d) await db.put('kv', d, 'draft')
    else await db.delete('kv', 'draft')
  }
  async wipe() {
    ;(await this.db)?.close()
    this.db = null
    await deleteDB(NAME)
  }
}

/** Used when the browser refuses storage (some private windows). Play works; nothing is kept. */
export class MemoryRepository implements Repository {
  private settings: Settings | null = null
  private profiles = new Map<string, Profile>()
  private list = new Map<string, Session>()
  private d: Draft | null = null
  async load() { return { settings: this.settings, profiles: [...this.profiles.values()] } }
  async saveSettings(s: Settings) { this.settings = s }
  async saveProfile(p: Profile) { this.profiles.set(p.id, p) }
  async deleteProfile(id: string) { this.profiles.delete(id); for (const s of this.list.values()) if (s.profileId === id) this.list.delete(s.id) }
  async sessions(id: string) { return [...this.list.values()].filter(s => s.profileId === id).sort((a, b) => b.startedAt - a.startedAt) }
  async saveSession(s: Session) { this.list.set(s.id, s) }
  async deleteSession(id: string) { this.list.delete(id) }
  async draft() { return this.d }
  async saveDraft(d: Draft | null) { this.d = d }
  async wipe() { this.settings = null; this.profiles.clear(); this.list.clear(); this.d = null }
}
