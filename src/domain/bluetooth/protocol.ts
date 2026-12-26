import type { Frame } from '../telemetry/types'

export interface Parsed { frame: Frame; warnings: string[] }

/** Everything the app needs to know about one manufacturer's telemetry. Parsing is pure and there is no way to write. */
export interface RowerProtocol {
  readonly id: string
  readonly name: string
  readonly experimental: boolean
  readonly service: string
  readonly characteristics: readonly string[]
  parse(characteristic: string, data: DataView): Parsed
}

/** Expands a 16-bit Bluetooth SIG number to its full UUID. */
export const uuid = (short: number) => `${short.toString(16).padStart(8, '0')}-0000-1000-8000-00805f9b34fb`

/** Reads little-endian fields in order and remembers whether the packet ran out. */
export class Cursor {
  offset = 0
  truncated = false
  private data: DataView
  constructor(data: DataView) { this.data = data }
  private take(size: number): number | null {
    if (this.truncated || this.offset + size > this.data.byteLength) { this.truncated = true; return null }
    const at = this.offset
    this.offset += size
    return at
  }
  u8() { const o = this.take(1); return o === null ? undefined : this.data.getUint8(o) }
  u16() { const o = this.take(2); return o === null ? undefined : this.data.getUint16(o, true) }
  s16() { const o = this.take(2); return o === null ? undefined : this.data.getInt16(o, true) }
  u24() { const o = this.take(3); return o === null ? undefined : this.data.getUint16(o, true) | (this.data.getUint8(o + 2) << 16) }
}

export function put(frame: Frame, key: keyof Frame, value: number | undefined, scale = 1, invalid: number[] = []): void {
  if (value !== undefined && !invalid.includes(value)) frame[key] = Math.round(value * scale * 1000) / 1000
}

export const toHex = (data: DataView) =>
  Array.from({ length: data.byteLength }, (_, i) => data.getUint8(i).toString(16).padStart(2, '0')).join(' ')

export function fromHex(text: string): DataView | null {
  const clean = text.replace(/0x/gi, '').replace(/[\s,:-]/g, '')
  if (!clean || clean.length % 2 || /[^0-9a-f]/i.test(clean)) return null
  return new DataView(Uint8Array.from(clean.match(/../g)!, b => parseInt(b, 16)).buffer)
}
