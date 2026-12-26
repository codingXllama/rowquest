import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname, sep } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve('src')
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f)
  return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []
})
const all = files(root).map(p => ({ path: relative(root, p).split(sep).join('/'), full: p, text: readFileSync(p, 'utf8') }))

const ALLOWED: Record<string, string[]> = {
  content: ['content', 'domain'],
  domain: ['domain', 'content'],
  application: ['application', 'domain', 'content'],
  infrastructure: ['infrastructure', 'application', 'domain', 'content'],
  ui: ['ui', 'application', 'domain', 'content'],
}

describe('architecture', () => {
  it('imports only point inward', () => {
    const bad: string[] = []
    for (const f of all) {
      const layer = f.path.split('/')[0]!
      const allowed = ALLOWED[layer]
      if (!allowed) continue
      for (const [, target] of f.text.matchAll(/(?:from|import)\s+'(\.[^']+)'/g)) {
        const to = relative(root, resolve(dirname(f.full), target!)).split(sep)[0]!
        if (!allowed.includes(to)) bad.push(`${f.path} -> ${target}`)
      }
      if (layer === 'domain' || layer === 'content') {
        if (/from '(?!\.)/.test(f.text)) bad.push(`${f.path} imports a package`)
        if (/\b(Date\.now|Math\.random|window|document|navigator|new Date\(\))/.test(f.text)) bad.push(`${f.path} is not pure`)
      }
    }
    expect(bad).toEqual([])
  })
  it('never writes to a Bluetooth device', () => {
    expect(all.filter(f => /writeValue|\.writeDescriptor/.test(f.text)).map(f => f.path)).toEqual([])
  })
  it('never builds HTML or code from text, and contacts nobody', () => {
    const risky = /dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/(?!localhost)[a-z]/
    expect(all.filter(f => risky.test(f.text)).map(f => f.path)).toEqual([])
  })
  it('contains no oscillator loop, melody or media track', () => {
    expect(all.filter(f => /<audio|new Audio\(|\.mp3|\.ogg/.test(f.text)).map(f => f.path)).toEqual([])
  })
})
