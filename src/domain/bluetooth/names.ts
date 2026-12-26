import { concept2Protocol } from './concept2'
import { FTMS_SERVICE, ROWER_DATA, ftmsProtocol } from './ftms'
import { HEART_RATE_MEASUREMENT, HEART_RATE_SERVICE } from './heartRate'
import { uuid, type RowerProtocol } from './protocol'

/** In order of preference. Add a manufacturer here. */
export const PROTOCOLS: readonly RowerProtocol[] = [ftmsProtocol, concept2Protocol]

const NAMES: Record<string, string> = {
  [FTMS_SERVICE]: 'Fitness Machine',
  [ROWER_DATA]: 'Rower Data',
  [uuid(0x2acc)]: 'Fitness Machine Feature',
  [uuid(0x2ad3)]: 'Training Status',
  [uuid(0x2ad6)]: 'Supported Resistance Range',
  [uuid(0x2ad9)]: 'Control Point (never used)',
  [uuid(0x2ada)]: 'Machine Status',
  [HEART_RATE_SERVICE]: 'Heart Rate',
  [HEART_RATE_MEASUREMENT]: 'Heart Rate Measurement',
  [uuid(0x180a)]: 'Device Information',
  [uuid(0x180f)]: 'Battery',
  [uuid(0x2a19)]: 'Battery Level',
  [concept2Protocol.service]: 'Concept2 Rowing',
}
export const uuidName = (id: string) => NAMES[id] ?? 'Unknown'
export const shortUuid = (id: string) => (id.endsWith('-0000-1000-8000-00805f9b34fb') ? '0x' + id.slice(4, 8).toUpperCase() : id)
