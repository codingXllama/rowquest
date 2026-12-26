import { expect, type Page } from '@playwright/test'

export async function begin(page: Page, name = 'Amal', query = '?speed=8') {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto('/' + query)
  await page.getByLabel('What should we call you?').fill(name)
  await page.getByRole('button', { name: 'Begin' }).click()
  await expect(page.getByRole('button', { name: /Adventure Campaign/ })).toBeVisible()
  return errors
}
export async function demo(page: Page) {
  await page.getByRole('button', { name: 'Play with the demo rower' }).click()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'rowing')
}
export const open = (page: Page, route: string) => page.evaluate(r => { location.hash = r }, route)

/**
 * Installs a fake Web Bluetooth rower that sends FTMS bytes. window.rower steers it.
 * It throws on any attempt to write, which the app must never do.
 */
export const fakeBluetooth = (options?: { limited?: boolean }) => {
  const full = (n: number) => `0000${n.toString(16)}-0000-1000-8000-00805f9b34fb`
  const state = { on: true, count: 0, distance: 0, writes: 0, rowing: true, requests: [] as unknown[] }
  const characteristic = Object.assign(new EventTarget(), {
    uuid: full(0x2ad1), value: null as DataView | null, properties: { notify: true, read: false, indicate: false, write: false, writeWithoutResponse: false },
    async startNotifications() { return characteristic },
    async writeValue() { state.writes++ }, async writeValueWithResponse() { state.writes++ }, async writeValueWithoutResponse() { state.writes++ },
  })
  const service = { uuid: full(0x1826), getCharacteristics: async () => [characteristic], getCharacteristic: async () => characteristic }
  const device = Object.assign(new EventTarget(), {
    name: 'Test Rower 3000', id: 'x',
    gatt: { connected: false, async connect() { if (!state.on) throw new DOMException('off', 'NetworkError'); return device.gatt }, disconnect() {}, getPrimaryServices: async () => { if (options?.limited) throw new Error('unsupported'); return [service] }, getPrimaryService: async (id: string) => { if (id !== service.uuid) throw new Error('none'); return service } },
  })
  let tick = 0
  setInterval(() => {
    if (!state.on) return
    if (state.rowing) { state.distance += 2; if (++tick % 3 === 0) state.count++ }
    // Stroke rate, stroke count, distance, pace. No power, no heart rate.
    const v = new DataView(new ArrayBuffer(10))
    v.setUint16(0, 0b1100, true); v.setUint8(2, 44); v.setUint16(3, state.count, true); v.setUint16(5, state.distance & 0xffff, true); v.setUint8(7, state.distance >> 16); v.setUint16(8, 150, true)
    characteristic.value = v
    characteristic.dispatchEvent(new Event('characteristicvaluechanged'))
  }, 100)
  Object.defineProperty(navigator, 'bluetooth', { value: { ...(options?.limited ? {} : { getAvailability: async () => true }), requestDevice: async (o: unknown) => { state.requests.push(o); return device } } })
  Object.assign(window, { rower: Object.assign(state, { drop() { state.on = false; device.dispatchEvent(new Event('gattserverdisconnected')) } }) })
}
