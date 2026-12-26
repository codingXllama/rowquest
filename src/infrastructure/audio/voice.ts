import type { Voice, VoiceInfo } from '../../application/ports'
import type { AudioSettings } from '../../application/settings'

/** Speaks with the voices already on the device, so it works offline and sends nothing anywhere. */
export class DeviceVoice implements Voice {
  private settings: AudioSettings | null = null
  private unlocked = false
  /** Kept so that Safari does not discard an utterance, and its end event, half way. */
  private current: SpeechSynthesisUtterance | null = null
  private readonly onSpeaking: (on: boolean) => void
  constructor(onSpeaking: (on: boolean) => void) { this.onSpeaking = onSpeaking }

  private get synth(): SpeechSynthesis | null { return 'speechSynthesis' in window ? window.speechSynthesis : null }

  configure(a: AudioSettings) { this.settings = a; if (a.silent || a.coach === 'off') this.stop() }

  /** iPad browsers only allow speech that began with a touch, so a silent one opens the way. */
  unlock() {
    if (this.unlocked || !this.synth) return
    this.unlocked = true
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    this.synth.speak(u)
  }

  voices(): VoiceInfo[] {
    return (this.synth?.getVoices() ?? []).filter(v => v.lang.toLowerCase().startsWith('en')).map(v => ({ id: v.voiceURI, name: v.name.replace(/^Microsoft |^Google /, '') }))
  }
  onVoices(f: () => void) {
    this.synth?.addEventListener?.('voiceschanged', f)
    return () => this.synth?.removeEventListener?.('voiceschanged', f)
  }

  say(text: string): Promise<void> {
    const { synth, settings } = this
    if (!synth || !settings || settings.silent || settings.volume === 0) return Promise.resolve()
    return new Promise(resolve => {
      const u = new SpeechSynthesisUtterance(text)
      const all = synth.getVoices(), english = all.filter(v => v.lang.toLowerCase().startsWith('en'))
      const voice = all.find(v => v.voiceURI === settings.voice) ?? english.find(v => /natural|premium|enhanced/i.test(v.name)) ?? english.find(v => v.default) ?? english[0]
      if (voice) u.voice = voice
      u.lang = voice?.lang ?? 'en'
      u.rate = 0.94
      u.volume = Math.min(1, settings.volume * 1.4)
      // Some browsers forget to report the end. Never wait forever.
      const limit = setTimeout(() => done(), 3000 + text.length * 110)
      const done = () => { clearTimeout(limit); if (this.current === u) { this.current = null; this.onSpeaking(false) } resolve() }
      u.onend = done
      u.onerror = done
      this.current = u
      this.onSpeaking(true)
      synth.speak(u)
    })
  }
  stop() { this.current = null; this.onSpeaking(false); this.synth?.cancel() }
}
