import { BoxGeometry, CapsuleGeometry, Color, CylinderGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry } from 'three'
import { cosmeticById, type Boat } from '../../content/cosmetics'
import { bendable } from './bend'
import { neonMaterial, withEdges } from './neon'
import { buildHull, buildOar, HULLS, merge, part } from './kit'

export interface BoatModel { group: Group; setPhase(phase: number, effort: number): void; dispose(): void }

/** Boat, oars and a faceless rower in a loose coat and cap. Rowers sit facing the stern, towards the camera. */
export function createBoat(boat: Boat, ghost = false, neon = false): BoatModel {
  const paint = cosmeticById(boat.paint) ?? cosmeticById('paint-oak')!
  const shape = HULLS[boat.hull] ?? HULLS['hull-skiff']!
  const solid = neon ? neonMaterial(new Color('#ffffff'), { own: true, opacity: ghost ? 0.4 : 1 }) : bendable(new MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: ghost, opacity: ghost ? 0.38 : 1, depthWrite: !ghost, emissive: new Color(ghost ? '#8fe9ff' : '#000000'), emissiveIntensity: ghost ? 0.5 : 0 }))
  const group = new Group()
  const add = (g: ReturnType<typeof merge>, to: Group = group) => { const m = new Mesh(neon ? withEdges(g) : g, solid); to.add(m); return m }
  add(buildHull(shape, paint.color!, paint.trim!))

  const oars = [-1, 1].map(side => {
    const pivot = new Group()
    pivot.position.set(side * (shape.width / 2 + 0.05), 0.55, 0)
    const inner = new Group()
    inner.scale.x = side
    pivot.add(inner)
    add(buildOar(paint.color!), inner)
    group.add(pivot)
    return pivot
  })

  const seat = new Group(), torso = new Group()
  seat.add(torso)
  group.add(seat)
  add(merge([
    part(new CapsuleGeometry(0.34, 0.62, 4, 10), '#2c6e7a', [0, 0.52, 0], [1.05, 1, 0.8]),
    part(new BoxGeometry(0.75, 0.12, 0.5), '#e9c46a', [0, 0.22, 0]),
    part(new CylinderGeometry(0.1, 0.11, 0.2, 8), '#c58d67', [0, 1.02, 0]),
    part(new SphereGeometry(0.25, 14, 10), '#c58d67', [0, 1.25, 0]),
    part(new SphereGeometry(0.275, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#f4efe2', [0, 1.29, 0]),
  ]), torso)
  const arms = [-1, 1].map(side => {
    const arm = new Group()
    arm.position.set(side * 0.36, 0.82, 0.05)
    add(merge([part(new CapsuleGeometry(0.1, 0.62, 3, 7), '#2c6e7a', [0, 0, 0.36], 1, [Math.PI / 2, 0, 0]), part(new SphereGeometry(0.1, 8, 6), '#c58d67', [0, 0, 0.76])]), arm)
    torso.add(arm)
    return arm
  })
  const legs = add(merge([-0.2, 0.2].flatMap(x => [part(new CapsuleGeometry(0.12, 0.7, 3, 7), '#33424d', [x, 0.15, 0.55], 1, [Math.PI / 2 - 0.35, 0, 0])])), seat)

  if (paint.id === 'paint-gold' && solid instanceof MeshLambertMaterial) solid.emissive.set('#5a4210')
  const pennant = cosmeticById(boat.pennant)
  let flag: Mesh | null = null
  if (pennant?.color) {
    add(merge([part(new CylinderGeometry(0.03, 0.03, 1.7, 5), '#e6cfa3', [0, 0.35 + shape.stern + 0.7, shape.length / 2 - 0.35])]))
    flag = add(merge([part(new BoxGeometry(0.04, 0.4, 0.95), pennant.color, [0, 0.35 + shape.stern + 1.35, shape.length / 2 + 0.15])]))
  }

  return {
    group,
    /** phase 0 is the catch. The drive takes the first third, the return the rest. */
    setPhase(phase, effort) {
      const drive = phase < 0.34
      const u = drive ? phase / 0.34 : (phase - 0.34) / 0.66
      const slide = drive ? u * u * (3 - 2 * u) : 1 - u * u * (3 - 2 * u)
      const dip = drive ? -0.16 : 0.13 * Math.sin(Math.min(1, u * 1.15) * Math.PI)
      oars.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.y = s * (0.62 - slide * 1.2) * effort; o.rotation.z = s * (effort > 0.05 ? dip - 0.03 : -0.05) })
      seat.position.set(0, 0.2, 0.35 - slide * 0.55 * effort)
      torso.rotation.x = (0.32 - slide * 0.62) * effort
      legs.scale.z = 0.72 + slide * 0.35
      arms.forEach(a => { a.scale.z = 1.05 - Math.max(0, slide - 0.6) * 1.1 * effort; a.rotation.x = 0.25 })
      if (flag) flag.rotation.y = Math.sin(phase * Math.PI * 2) * 0.08
    },
    dispose() { group.traverse(o => { if (o instanceof Mesh) o.geometry.dispose() }); solid.dispose() },
  }
}
