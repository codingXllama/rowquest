import type { Frame } from '../telemetry/types'
import { Cursor, put, uuid, type Parsed, type RowerProtocol } from './protocol'

export const FTMS_SERVICE = uuid(0x1826)
export const ROWER_DATA = uuid(0x2ad1)

/** Bytes used by each optional field group, by flag bit. Bit 0 is inverted and handled apart. */
const SIZES: Record<number, number> = { 1: 1, 2: 3, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 5, 9: 1, 10: 1, 11: 2, 12: 2 }

export function parseRowerData(data: DataView): Parsed {
  const frame: Frame = {}
  const warnings: string[] = []
  const c = new Cursor(data)
  const flags = c.u16()
  if (flags === undefined) return { frame, warnings: ['Packet is shorter than its flags field'] }
  const has = (bit: number) => (flags & (1 << bit)) !== 0

  let expected = 2 + (has(0) ? 0 : 3)
  for (const [bit, size] of Object.entries(SIZES)) if (has(Number(bit))) expected += size
  // FTMS 1.0.1 shortened resistance level from two bytes to one. Only the packet length tells them apart.
  const shortResistance = has(7) && data.byteLength === expected - 1

  if (!has(0)) {
    put(frame, 'strokeRate', c.u8(), 0.5)
    put(frame, 'strokeCount', c.u16())
  }
  if (has(1)) put(frame, 'averageStrokeRate', c.u8(), 0.5)
  if (has(2)) put(frame, 'distance', c.u24())
  if (has(3)) put(frame, 'pace', c.u16(), 1, [0, 0xffff])
  if (has(4)) put(frame, 'averagePace', c.u16(), 1, [0, 0xffff])
  if (has(5)) put(frame, 'power', c.s16())
  if (has(6)) put(frame, 'averagePower', c.s16())
  if (has(7)) put(frame, 'resistance', shortResistance ? c.u8() : c.s16())
  if (has(8)) { put(frame, 'energy', c.u16(), 1, [0xffff]); c.u16(); c.u8() }
  if (has(9)) put(frame, 'heartRate', c.u8(), 1, [0, 0xff])
  if (has(10)) c.u8()
  if (has(11)) put(frame, 'elapsedTime', c.u16())
  if (has(12)) put(frame, 'remainingTime', c.u16())

  if (c.truncated) warnings.push(`Packet has ${data.byteLength} bytes, its flags promise ${expected}`)
  else if (c.offset < data.byteLength) warnings.push(`${data.byteLength - c.offset} unread bytes at the end`)
  return { frame, warnings }
}

/** Builds a Rower Data packet. Used by the simulated rower so that demo play runs the real parser. */
export function encodeRowerData(frame: Frame): DataView {
  const bytes: number[] = []
  let flags = 0
  const le = (value: number, size: number) => { for (let i = 0; i < size; i++) bytes.push((Math.round(value) >> (8 * i)) & 0xff) }
  const field = (bit: number, value: number | undefined, size: number) => {
    if (value === undefined) return
    flags |= 1 << bit
    le(value, size)
  }
  if (frame.strokeRate !== undefined) { le(frame.strokeRate * 2, 1); le(frame.strokeCount ?? 0, 2) } else flags |= 1
  field(1, frame.averageStrokeRate === undefined ? undefined : frame.averageStrokeRate * 2, 1)
  field(2, frame.distance, 3)
  field(3, frame.pace, 2)
  field(4, frame.averagePace, 2)
  field(5, frame.power, 2)
  field(6, frame.averagePower, 2)
  field(7, frame.resistance, 2)
  field(9, frame.heartRate, 1)
  field(11, frame.elapsedTime, 2)
  return new DataView(Uint8Array.from([flags & 0xff, flags >> 8, ...bytes]).buffer)
}

export const ftmsProtocol: RowerProtocol = {
  id: 'ftms',
  name: 'Fitness Machine Service (FTMS)',
  experimental: false,
  service: FTMS_SERVICE,
  characteristics: [ROWER_DATA],
  parse: (_characteristic, data) => parseRowerData(data),
}
