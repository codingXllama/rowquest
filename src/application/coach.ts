import { CALM_TALKS, CUES, TALKS, type CueKind } from '../content/coach'
import type { Voice } from './ports'
import type { CoachStyle } from './settings'

const FIRST_TALK = 40
const BETWEEN_TALKS = 210
const BETWEEN_CUES = 18
/** Reading time, so captions stay up long enough even without a voice. */
const readingMs = (text: string) => 900 + text.split(' ').length * 330

/** Decides when to speak. One thing at a time, with plenty of quiet in between. */
export class Coach {
  caption: string | null = null
  private queue: string[] = []
  private spoken = true
  private until = 0
  private nextTalk = FIRST_TALK
  private quietUntil = 0
  private turn: number
  private generation = 0

  private readonly voice: Voice
  private readonly style: () => CoachStyle
  private readonly calm: boolean
  constructor(voice: Voice, style: () => CoachStyle, calm: boolean, seed: number) {
    this.voice = voice
    this.style = style
    this.calm = calm
    this.turn = seed % 97
  }

  cue(kind: CueKind, activeTime: number, important = false): void {
    if (this.style() === 'off' || (this.calm && kind !== 'start')) return
    if (!important && (this.queue.length || this.caption || activeTime < this.quietUntil)) return
    if (important) this.hush()
    this.quietUntil = activeTime + BETWEEN_CUES
    const lines = CUES[kind]
    this.queue.push(lines[this.turn++ % lines.length]!)
  }

  /** Call every frame. Talks wait for a moment when nothing else is being said. */
  update(now: number, activeTime: number, rowing: boolean): void {
    if (this.style() === 'off') { if (this.caption) this.hush(); return }
    if (this.style() === 'full' && rowing && activeTime >= this.nextTalk && !this.queue.length && !this.caption) {
      const talks = this.calm ? CALM_TALKS : TALKS
      this.queue.push(...talks[this.turn++ % talks.length]!)
      this.nextTalk = activeTime + BETWEEN_TALKS
    }
    if (this.caption && (!this.spoken || now < this.until)) return
    const line = this.queue.shift()
    this.caption = line ?? null
    if (!line) return
    this.until = now + readingMs(line)
    this.spoken = false
    const generation = this.generation
    void this.voice.say(line).then(() => { if (generation === this.generation) this.spoken = true })
  }

  hush(): void {
    this.generation++
    this.queue = []
    this.caption = null
    this.spoken = true
    this.voice.stop()
  }
}
