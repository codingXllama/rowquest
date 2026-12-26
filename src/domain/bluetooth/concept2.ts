import type { Frame } from '../telemetry/types'
import { Cursor, put, type RowerProtocol } from './protocol'

const pm = (id: string) => `ce0600${id}-43e5-11e4-916c-0800200c9a66`

/**
 * Concept2 PM5. Byte offsets follow the open-source ergarcade/pm5-base project and have not been
 * checked against a real monitor, so the protocol is marked experimental.
 */
export const concept2Protocol: RowerProtocol = {
  id: 'concept2',
  name: 'Concept2 PM5',
  experimental: true,
  service: pm('30'),
  characteristics: ['31', '32', '33', '35', '36'].map(pm),
  parse(characteristic, data) {
    const frame: Frame = {}
    const c = new Cursor(data)
    put(frame, 'elapsedTime', c.u24(), 0.01)
    switch (characteristic) {
      case pm('31'):
        put(frame, 'distance', c.u24(), 0.1)
        c.offset = 18
        put(frame, 'dragFactor', c.u8(), 1, [0])
        break
      case pm('32'):
        c.u16()
        put(frame, 'strokeRate', c.u8())
        put(frame, 'heartRate', c.u8(), 1, [0, 0xff])
        put(frame, 'pace', c.u16(), 0.01, [0, 0xffff])
        put(frame, 'averagePace', c.u16(), 0.01, [0, 0xffff])
        break
      case pm('33'):
        c.u8()
        put(frame, 'averagePower', c.u16())
        break
      case pm('35'):
        put(frame, 'distance', c.u24(), 0.1)
        c.u8()
        put(frame, 'driveTime', c.u8(), 0.01)
        put(frame, 'recoveryTime', c.u16(), 0.01)
        c.offset = 18
        put(frame, 'strokeCount', c.u16())
        break
      case pm('36'):
        put(frame, 'power', c.u16())
        c.u16()
        put(frame, 'strokeCount', c.u16())
        break
      default:
        return { frame: {}, warnings: ['Unknown PM5 characteristic'] }
    }
    return { frame, warnings: c.truncated ? [`Packet has only ${data.byteLength} bytes`] : [] }
  },
}
