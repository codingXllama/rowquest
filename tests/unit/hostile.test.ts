import { describe, expect, it } from 'vitest'
import { PROTOCOLS } from '../../src/domain/bluetooth/names'
import { parseHeartRate } from '../../src/domain/bluetooth/heartRate'
import { FrameCorrector, quirkFor } from '../../src/domain/bluetooth/quirks'
import { random } from '../../src/domain/game/random'
import { GameEngine } from '../../src/domain/game/engine'
import { sessionsToCsv } from '../../src/domain/sessions/export'
import { Recorder } from '../../src/domain/sessions/recorder'
import { boatSpeed, TelemetryHub } from '../../src/domain/telemetry/hub'
import { session } from './fixtures'

/** Anyone nearby can run a device that calls itself a rower, so its data must be treated as hostile. */
describe('a hostile Bluetooth device', () => {
  it('cannot crash the game, freeze it or produce impossible values with junk packets', () => {
    for (const name of ['MRK-CRYDN-EVIL', 'Rower']) {
      const rnd = random(99), hub = new TelemetryHub(), corrector = new FrameCorrector(name), recorder = new Recorder()
      hub.traits = quirkFor(name)?.traits ?? hub.traits
      const engine = new GameEngine({ seed: 1, lanes: 3, cruise: 2.5, minutes: 600, difficulty: 'steady', steering: 'cadence', comfort: { low: 18, high: 26 }, obstacles: true, weights: { glint: 1, current: 1, rhythm: 1 }, endless: true, scored: true })
      engine.start()
      const bad: string[] = []
      for (let i = 0; i < 20000; i++) {
        const data = new DataView(Uint8Array.from({ length: Math.floor(rnd() * 24) }, () => Math.floor(rnd() * 256)).buffer)
        const protocol = PROTOCOLS[Math.floor(rnd() * PROTOCOLS.length)]!
        const { frame } = rnd() < 0.1 ? parseHeartRate(data) : protocol.parse(protocol.characteristics[Math.floor(rnd() * protocol.characteristics.length)]!, data)
        if (!Object.values(frame).every(Number.isFinite)) bad.push(`packet ${i}`)
        const t = i * 100
        hub.push(corrector.apply(frame, t), 'measured', t)
        const r = hub.read(t), speed = boatSpeed(r, hub.isRowing(t))
        if (!Object.values(r).every(v => Number.isFinite(v.value)) || !(speed >= 0 && speed <= 7)) bad.push(`reading ${i}`)
        engine.step(0.05, { speed, strokeRate: r.strokeRate?.value ?? null, rowing: hub.isRowing(t) })
        recorder.update(r, engine.activeTime, engine.distance, true)
      }
      expect(bad).toEqual([])
      expect(Number.isFinite(engine.distance)).toBe(true)
      expect(engine.lane).toBeGreaterThanOrEqual(0)
      expect(engine.lane).toBeLessThanOrEqual(2)
      expect(engine.moments.length).toBeLessThan(200)
    }
  })
  it('cannot plant a spreadsheet formula through its name', () => {
    for (const device of ['=cmd|x', '+1+1', '-2+3', '@SUM(A1)', '\t=1', '\r=1']) {
      // The name must arrive with a leading apostrophe, which makes a spreadsheet show it as plain text.
      expect(sessionsToCsv([session({ device })])).toContain(`'${device}`)
    }
  })
})
