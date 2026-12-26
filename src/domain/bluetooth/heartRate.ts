import { Cursor, put, uuid, type Parsed } from './protocol'

export const HEART_RATE_SERVICE = uuid(0x180d)
export const HEART_RATE_MEASUREMENT = uuid(0x2a37)

export function parseHeartRate(data: DataView): Parsed {
  const c = new Cursor(data)
  const flags = c.u8() ?? 0
  const frame = {}
  const contactSupported = (flags & 0b100) !== 0, contact = (flags & 0b010) !== 0
  const bpm = flags & 1 ? c.u16() : c.u8()
  if (contactSupported && !contact) return { frame, warnings: ['The sensor reports no skin contact'] }
  put(frame, 'heartRate', bpm, 1, [0, 0xff, 0xffff])
  return { frame, warnings: c.truncated ? ['Heart rate packet is too short'] : [] }
}
