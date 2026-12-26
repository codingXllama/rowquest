import { BoxGeometry, BufferAttribute, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { PropKind } from '../../content/worlds'
import { noise } from './noise'

type V3 = [number, number, number]
/** A primitive with one colour, moved into place. */
export function part(g: BufferGeometry, color: string, at: V3 = [0, 0, 0], scale: V3 | number = 1, turn: V3 = [0, 0, 0]): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g
  const s = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale)
  out.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), s))
  const c = new Color(color), n = out.getAttribute('position').count
  const colors = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3)
  out.setAttribute('color', new BufferAttribute(colors, 3))
  out.deleteAttribute('uv')
  return out
}
export const merge = (parts: BufferGeometry[]): BufferGeometry => mergeGeometries(parts)!

const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d)
const cone = (r: number, h: number, n = 7) => new ConeGeometry(r, h, n)
const rod = (a: number, b: number, h: number, n = 7) => new CylinderGeometry(a, b, h, n)
const ball = (r: number, d = 1) => new IcosahedronGeometry(r, d)
const dome = (r: number) => new SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2)

/** Pushes vertices around so that a ball reads as stone or foliage. */
function rough(g: BufferGeometry, amount: number, seed: number): BufferGeometry {
  const p = g.getAttribute('position'), v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    v.multiplyScalar(1 + (noise(v.x * 2.1 + seed + 50, v.y * 2.1 + v.z * 1.7 + 50) - 0.5) * amount)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}
const shade = (hex: string, by: number) => '#' + new Color(hex).offsetHSL(0, 0, by).getHexString()

function gableRoof(w: number, h: number, d: number, color: string, y: number): BufferGeometry {
  return part(rod(0.001, 0.7072, 1, 4), color, [0, y + h / 2, 0], [w, h, d], [0, 0, 0]).applyMatrix4(new Matrix4())
}
const windows = (xs: number[], y: number, z: number, color = '#ffe2a0') => xs.map(x => part(box(0.55, 0.8, 0.1), color, [x, y, z]))

const BUILD: Record<PropKind, (tint?: string) => BufferGeometry[]> = {
  pine: (t = '#2c6249') => [part(rod(0.18, 0.28, 1.6), '#6b4a34', [0, 0.8, 0]), part(cone(1.9, 2.8), t, [0, 2.6, 0]), part(cone(1.5, 2.5), shade(t, 0.03), [0, 4.1, 0]), part(cone(1, 2.2), shade(t, 0.06), [0, 5.6, 0])],
  broadleaf: (t = '#4f9a48') => [part(rod(0.2, 0.36, 2.6), '#70503a', [0, 1.3, 0]), part(rough(ball(1.9), 0.5, 1), t, [0, 3.9, 0]), part(rough(ball(1.3), 0.5, 5), shade(t, 0.05), [1.2, 3.3, 0.4]), part(rough(ball(1.2), 0.5, 9), shade(t, -0.04), [-1.1, 3.2, -0.3])],
  blossom: () => [part(rod(0.16, 0.34, 2.6), '#5d4038', [0, 1.3, 0], 1, [0, 0, 0.12]), part(rough(ball(1.8), 0.5, 2), '#f4b3c6', [0.1, 3.7, 0]), part(rough(ball(1.3), 0.5, 3), '#fbd3de', [1.4, 3.3, 0.3]), part(rough(ball(1.2), 0.5, 7), '#eb9bb3', [-1.3, 3.2, 0])],
  palm: () => {
    const out = [part(rod(0.16, 0.24, 2.6), '#93714a', [0.12, 1.3, 0], 1, [0, 0, -0.1]), part(rod(0.13, 0.17, 2.8), '#a07d54', [0.52, 3.8, 0], 1, [0, 0, -0.2])]
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), c = i % 2 ? '#3f9150' : '#55a75a'
      out.push(part(box(1.6, 0.07, 0.55), c, [0.8 + x * 0.75, 5.3, z * 0.75], 1, [0, -a, 0.12]), part(cone(0.27, 1.6, 4), c, [0.8 + x * 2.05, 4.95, z * 2.05], [1, 1, 0.3], [Math.PI / 2 * z, 0, -Math.PI / 2 * x - 0.35 * Math.sign(x || 1)]))
    }
    out.push(part(ball(0.32, 0), '#8a5a2c', [0.8, 5.05, 0.1]))
    return out
  },
  cypress: () => [part(rod(0.12, 0.16, 0.8), '#6b4a34', [0, 0.4, 0]), part(rough(ball(1), 0.2, 4), '#2f6444', [0, 3.3, 0], [0.75, 2.9, 0.75])],
  reeds: () => [[-0.4, 0, 1.6], [0, 0.3, 2.1], [0.35, -0.1, 1.8], [0.6, 0.35, 1.4], [-0.15, -0.35, 1.5]].map(([x, z, h], i) => part(cone(0.09, h!, 4), i % 2 ? '#8aa656' : '#6f9148', [x!, h! / 2, z!], 1, [0, 0, (x! - 0.1) * -0.25])),
  cactus: () => [part(rod(0.3, 0.34, 2.8), '#4f8a56', [0, 1.4, 0]), part(rod(0.18, 0.18, 0.9), '#4f8a56', [0.55, 1.4, 0], 1, [0, 0, Math.PI / 2]), part(rod(0.18, 0.18, 1.1), '#5b9860', [0.95, 1.95, 0]), part(rod(0.16, 0.16, 0.8), '#5b9860', [-0.6, 2.2, 0])],
  rock: (t = '#8b9390') => [part(rough(ball(1.4), 0.7, 11), t, [0, 0.5, 0], [1.2, 0.85, 1]), part(rough(ball(0.8), 0.7, 21), shade(t, -0.05), [1.5, 0.2, 0.5])],
  pillar: () => [part(rough(rod(1.7, 2.6, 4, 8), 0.3, 2), '#a94f36', [0, 2, 0]), part(rough(rod(1.5, 1.8, 3, 8), 0.3, 4), '#c56a45', [0.1, 5.4, 0]), part(rough(rod(2.1, 1.6, 2.4, 8), 0.3, 6), '#d98a5b', [0, 8, 0])],
  iceberg: () => [part(rough(ball(2.4), 0.8, 13), '#dff3fa', [0, 1, 0], [1.2, 1.3, 1]), part(rough(cone(1.4, 4, 6), 0.4, 3), '#bfe3f0', [0.9, 2.6, 0.2])],
  igloo: () => [part(dome(1.8), '#f3fafc', [0, 0, 0]), part(rod(0.8, 0.8, 1.6, 10), '#d8ebf2', [0, 0.3, 1.7], 1, [Math.PI / 2, 0, 0]), part(box(0.8, 0.8, 0.1), '#ffcf7a', [0, 0.35, 2.5])],
  cottage: (t = '#f0e4cc') => [part(box(3.4, 2.2, 2.8), t, [0, 1.1, 0]), gableRoof(5.4, 2, 4.6, '#a4523c', 2.2).rotateY(Math.PI / 4 * 0), part(box(0.5, 1.4, 0.5), '#8b8078', [1, 3.6, 0]), part(box(0.8, 1.4, 0.1), '#6b4630', [0, 0.7, 1.42]), ...windows([-1.05, 1.05], 1.3, 1.42)],
  mudhouse: (t = '#e3bd87') => [part(box(4, 2.6, 3.4), t, [0, 1.3, 0]), part(box(2.4, 2, 2.4), shade(t, 0.04), [-0.6, 3.4, -0.2]), part(box(4.2, 0.25, 3.6), shade(t, -0.06), [0, 2.65, 0]), part(box(0.9, 1.5, 0.1), '#2e7f86', [0.8, 0.75, 1.72]), ...windows([-1.1], 1.4, 1.72), ...windows([-0.6], 3.5, 1.02)],
  longhouse: () => [part(box(5.4, 1.8, 2.8), '#8a5a3c', [0, 0.9, 0]), part(new CylinderGeometry(1.9, 1.9, 5.8, 3), '#5f7a4c', [0, 2.5, 0], [0.9, 1, 1], [0, 0, Math.PI / 2]), ...windows([-1.6, 1.6], 1, 1.42), part(box(0.8, 1.3, 0.1), '#3e2a20', [0, 0.65, 1.42])],
  boathouse: () => [...[-2.4, 2.4].flatMap(x => [-1.8, 1.8].map(z => part(rod(0.18, 0.18, 3), '#5c4433', [x, 0, z]))), part(box(6, 0.3, 4.6), '#8d6b4e', [0, 1.5, 0]), part(box(4.4, 2.3, 3.2), '#b4513e', [0, 2.8, 0]), part(new CylinderGeometry(2.3, 2.3, 5, 3), '#4c4f55', [0, 4.6, 0], [0.75, 1, 1], [0, 0, Math.PI / 2]), ...windows([-1.2, 1.2], 2.9, 1.62)],
  pavilion: () => [part(box(6.4, 0.6, 6.4), '#e9d3a6', [0, 0.3, 0]), ...[-2.5, 2.5].flatMap(x => [-2.5, 2.5].map(z => part(rod(0.3, 0.36, 3.6, 8), '#f6ead0', [x, 2.4, z]))), part(box(6, 0.7, 6), '#f0dcb4', [0, 4.5, 0]), part(dome(2.4), '#1f9a98', [0, 4.8, 0], [1, 1.15, 1]), part(rod(0.05, 0.12, 1), '#e2b54a', [0, 8, 0])],
  lighthouse: () => [part(rough(ball(3), 0.6, 5), '#8b8f8c', [0, 0, 0], [1.3, 0.6, 1.3]), part(rod(1, 1.6, 4, 12), '#f7f4ea', [0, 3.4, 0]), part(rod(0.85, 1, 2, 12), '#c9483a', [0, 6.4, 0]), part(rod(0.75, 0.85, 1.6, 12), '#f7f4ea', [0, 8.2, 0]), part(rod(1.2, 1.2, 0.2, 12), '#3c4348', [0, 9.1, 0]), part(rod(0.6, 0.6, 1.1, 10), '#ffe08a', [0, 9.7, 0]), part(cone(0.95, 0.9, 12), '#c9483a', [0, 10.7, 0])],
  tower: (t = '#d9c7a0') => [part(rod(1.5, 1.8, 7, 10), t, [0, 3.5, 0]), part(rod(1.8, 1.8, 0.4, 10), shade(t, -0.1), [0, 7.1, 0]), part(cone(2, 2.4, 10), '#3d7d8f', [0, 8.5, 0]), ...[2, 3.6, 5.2].map(y => part(box(0.5, 0.8, 0.2), '#ffe2a0', [0, y, 1.68]))],
  pylon: () => [part(box(1.8, 11, 1.8), '#8fb4c6', [0, 5.5, 0]), part(box(1.2, 15, 1.2), '#b9d6e0', [1.5, 7.5, -0.6]), ...[2, 4, 6, 8, 10].map(y => part(box(1.84, 0.18, 1.84), '#7ff0e6', [0, y, 0]))],
  arch: () => [part(rough(rod(1.4, 1.9, 7, 8), 0.25, 3), '#c9b896', [-4, 3.5, 0]), part(rough(rod(1.4, 1.9, 7, 8), 0.25, 8), '#c9b896', [4, 3.5, 0]), part(new TorusGeometry(4, 1.2, 6, 12, Math.PI), '#d8c8a6', [0, 6.6, 0])],
}

export const buildProp = (kind: PropKind, tint?: string): BufferGeometry => merge(BUILD[kind](tint))

export function buildObstacle(kind: 'rock' | 'log' | 'ice' | 'buoy'): BufferGeometry {
  if (kind === 'log') return merge([part(rod(0.55, 0.6, 3.6, 9), '#7a5536', [0, 0.15, 0], 1, [0, 0.4, Math.PI / 2]), part(rod(0.12, 0.2, 0.9, 6), '#7a5536', [0.7, 0.75, 0], 1, [0, 0, 0.4])])
  if (kind === 'ice') return merge([part(rough(ball(1.5), 0.8, 17), '#d3eef7', [0, 0.3, 0], [1.1, 0.8, 1])])
  if (kind === 'buoy') return merge([part(rod(0.7, 0.9, 0.9, 10), '#d9452f', [0, 0.3, 0]), part(cone(0.6, 1.4, 10), '#f7f3e8', [0, 1.4, 0]), part(ball(0.2, 0), '#ffd166', [0, 2.2, 0])])
  return buildProp('rock', '#75807c')
}

export const buildCheckpoint = (width: number): BufferGeometry => merge([
  ...[-1, 1].flatMap(s => [part(rod(0.22, 0.3, 7, 8), '#f7efdc', [s * width / 2, 3, 0]), part(rod(0.9, 1.1, 0.8, 10), '#d9452f', [s * width / 2, 0.1, 0]), part(ball(0.45), '#ffd166', [s * width / 2, 6.8, 0])]),
  ...Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = (t - 0.5) * width; return part(cone(0.42, 0.95, 3), i % 2 ? '#ffd166' : '#5fe0c8', [x, 5.7 - Math.sin(t * Math.PI) * 1.2, 0], [1, 1, 0.2], [Math.PI, 0, 0]) }),
])
export const buildGatePost = (): BufferGeometry => merge([part(rod(0.5, 0.65, 0.6, 9), '#f7efdc', [0, 0.1, 0]), part(rod(0.09, 0.09, 1.8, 6), '#f7efdc', [0, 1, 0]), part(ball(0.34), '#c79bff', [0, 2.1, 0])])
/** A lantern: a light held in a small frame, so it is recognisable without colour. */
export const buildGlint = (): BufferGeometry => merge([part(ball(0.55, 1), '#fff2b8', [0, 0, 0]), part(new TorusGeometry(0.85, 0.07, 6, 20), '#ffc94a', [0, 0, 0]), part(new TorusGeometry(0.85, 0.07, 6, 20), '#ffc94a', [0, 0, 0], 1, [0, Math.PI / 2, 0])])

// Boats
export interface HullShape { length: number; width: number; depth: number; bow: number; stern: number; sharp: number }
export const HULLS: Record<string, HullShape> = {
  'hull-skiff': { length: 6.4, width: 1.55, depth: 0.62, bow: 0.5, stern: 0.25, sharp: 1.1 },
  'hull-shell': { length: 9.4, width: 0.95, depth: 0.45, bow: 0.12, stern: 0.12, sharp: 0.8 },
  'hull-dhow': { length: 7, width: 1.75, depth: 0.7, bow: 1.5, stern: 0.6, sharp: 1.3 },
  'hull-faering': { length: 7.2, width: 1.6, depth: 0.6, bow: 1.7, stern: 1.6, sharp: 1.2 },
  'hull-glider': { length: 7.6, width: 1.4, depth: 0.5, bow: 0.25, stern: 0.5, sharp: 0.7 },
}
/** Lofts a hull from bow (-z) to stern. Two shells, one inside the other, joined by a coloured rim. */
export function buildHull(shape: HullShape, paint: string, trim: string): BufferGeometry {
  const N = 18, M = 8, parts: BufferGeometry[] = []
  const point = (i: number, j: number, inset: number): Vector3 => {
    const t = i / N, u = t * 2 - 1
    const w = (shape.width / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), shape.sharp * 0.6) * (1 - inset) + 0.02
    const lift = u < 0 ? shape.bow * Math.pow(-u, 3) : shape.stern * Math.pow(u, 3)
    const a = (j / M) * Math.PI
    return new Vector3(-Math.cos(a) * w, 0.35 + lift - Math.pow(Math.sin(a), 0.7) * shape.depth * (1 - inset * 1.4) * (1 - 0.45 * u * u) + (j === 0 || j === M ? 0 : 0), u * shape.length / 2)
  }
  const shell = (inset: number, color: string, flip: boolean) => {
    const pos: number[] = []
    const tri = (a: Vector3, b: Vector3, c: Vector3) => (flip ? [a, c, b] : [a, b, c]).forEach(v => pos.push(v.x, v.y, v.z))
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const a = point(i, j, inset), b = point(i + 1, j, inset), c = point(i + 1, j + 1, inset), d = point(i, j + 1, inset)
      tri(a, b, c); tri(a, c, d)
    }
    const g = new BoxGeometry(1, 1, 1).toNonIndexed()
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length), 3))
    g.setAttribute('uv', new BufferAttribute(new Float32Array(pos.length / 3 * 2), 2))
    g.computeVertexNormals()
    parts.push(part(g, color))
  }
  shell(0, paint, false)
  shell(0.14, shade(paint, 0.08), true)
  for (let i = 0; i < N; i++) for (const j of [0, M]) {
    const a = point(i, j, 0.04), b = point(i + 1, j, 0.04), mid = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a)
    parts.push(part(box(0.1, 0.09, d.length() + 0.03), trim, [mid.x, mid.y + 0.03, mid.z], 1, [-Math.asin(d.y / d.length()), Math.atan2(d.x, d.z), 0]))
  }
  parts.push(part(box(shape.width * 0.8, 0.07, 0.4), trim, [0, 0.22, 0.25]))
  return merge(parts)
}
export const buildOar = (paint: string): BufferGeometry => merge([part(rod(0.045, 0.045, 3.9, 6), '#e6cfa3', [1.25, 0, 0], 1, [0, 0, Math.PI / 2]), part(box(0.95, 0.07, 0.38), paint, [3.45, 0, 0])])
