import { type BufferGeometry, Color, type Material, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import type { World } from '../../content/worlds'
import type { GameEngine } from '../../domain/game/engine'
import type { Moment } from '../../domain/game/course'
import { bend, bendable, GLSL_BEND } from './bend'
import { neonMaterial, withEdges } from './neon'
import { buildCheckpoint, buildGatePost, buildGlint, buildObstacle } from './kit'

export const laneWidth = (lanes: number) => (lanes === 5 ? 4 : 5.2)
export const laneX = (lane: number, lanes: number) => (lane - (lanes - 1) / 2) * laneWidth(lanes)
const VIEW = 320
const POSTS = 60
const BUOYS = 160
const BUOY_GAP = 9

const strip = () => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide,
  uniforms: { uBend: bend, time: { value: 0 }, color: { value: new Color('#5fe0c8') }, length: { value: 1 }, on: { value: 0 } },
  vertexShader: `varying vec2 v; uniform float length; varying float d; ${GLSL_BEND}
    void main(){ v=vec2(uv.x,uv.y*length); vec4 m=bendView(modelViewMatrix*vec4(position,1.)); d=-m.z; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform float time, length, on; uniform vec3 color; varying vec2 v; varying float d;
    void main(){ float x=abs(v.x-.5)*2.; float chev=fract((v.y+x*2.2-time*5.)/6.);
      float a=.2+.12*on+smoothstep(.0,.08,chev)*smoothstep(.42,.3,chev)*.45+smoothstep(.86,.95,x)*.65;
      a*=smoothstep(0.,2.,v.y)*smoothstep(length,length-2.,v.y)*smoothstep(320.,200.,d)*smoothstep(1.02,.98,x);
      gl_FragColor=vec4(mix(color,vec3(1.),on*.25),a);
      #include <colorspace_fragment>
    }`,
})

/** Draws the course. Everything is pooled, so nothing is created while rowing. */
export class MomentsLayer {
  readonly group = new Group()
  private lambert: Material
  private bright = bendable(new MeshBasicMaterial({ vertexColors: true }))
  private buoyMaterial = bendable(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }))
  private glints: InstancedMesh
  private obstacles: InstancedMesh
  private posts: InstancedMesh
  private arches: InstancedMesh
  private buoys: InstancedMesh
  private strips: Mesh<PlaneGeometry, ShaderMaterial>[]
  private m = new Matrix4()
  private p = new Vector3()
  private q = new Quaternion()
  private s = new Vector3()
  private up = new Vector3(0, 1, 0)
  private readonly lanes: number

  constructor(world: World, lanes: number, neon: boolean) {
    this.lambert = neon ? neonMaterial(new Color('#ffffff'), { own: true }) : bendable(new MeshLambertMaterial({ vertexColors: true, flatShading: true }))
    const solid = (g: BufferGeometry) => (neon ? withEdges(g) : g)
    this.lanes = lanes
    const pool = (g: ConstructorParameters<typeof InstancedMesh>[0], mat: ConstructorParameters<typeof InstancedMesh>[1], n: number) => {
      const mesh = new InstancedMesh(g, mat, n)
      mesh.frustumCulled = false
      this.group.add(mesh)
      return mesh
    }
    this.glints = pool(buildGlint(), this.bright, 60)
    this.obstacles = pool(solid(buildObstacle(world.obstacle)), this.lambert, 16)
    this.posts = pool(solid(buildGatePost()), this.lambert, POSTS)
    this.arches = pool(solid(buildCheckpoint(lanes * laneWidth(lanes) + 3)), this.lambert, 4)
    this.buoys = pool(new SphereGeometry(0.17, 7, 5), this.buoyMaterial, BUOYS)
    const plane = new PlaneGeometry(1, 1, 1, 40)
    plane.rotateX(-Math.PI / 2)
    this.strips = Array.from({ length: 6 }, () => {
      const mesh = new Mesh(plane, strip())
      mesh.frustumCulled = false
      mesh.renderOrder = 2
      this.group.add(mesh)
      return mesh
    })
  }

  private set(mesh: InstancedMesh, i: number, x: number, y: number, z: number, size: number, turn = 0) {
    mesh.setMatrixAt(i, this.m.compose(this.p.set(x, y, z), this.q.setFromAxisAngle(this.up, turn), this.s.setScalar(size)))
  }

  update(engine: GameEngine, distance: number, scale: number, time: number) {
    const { lanes } = this
    const n = { glint: 0, obstacle: 0, post: 0, arch: 0, strip: 0 }
    const zOf = (d: number) => -(d - distance) * scale
    const width = laneWidth(lanes), edge = (lanes * width) / 2
    for (const m of engine.moments) {
      const z = zOf(m.start), far = zOf(m.end)
      if (far > 18) continue
      if (z < -VIEW) break
      const state = engine.resolved.get(m.id)
      const bob = Math.sin(time * 1.6 + m.id) * 0.14
      if (m.kind === 'glint') {
        if (state === 'done' || n.glint >= 60) continue
        this.set(this.glints, n.glint++, laneX(m.lane!, lanes), 1.5 + bob, z, 1.05, time * 1.2 + m.id)
      } else if (m.kind === 'obstacle' && n.obstacle < 16) {
        this.set(this.obstacles, n.obstacle++, laneX(m.lane!, lanes), bob * 0.5, z, 1.15, m.id)
      } else if (m.kind === 'checkpoint' && n.arch < 4) {
        this.set(this.arches, n.arch++, 0, bob * 0.4, z, 1)
      } else if (m.kind === 'rhythm') {
        const gap = 9, count = Math.floor((z - far) / gap)
        for (let i = 0; i <= count; i++) {
          const pz = z - i * gap
          if (pz < -VIEW || pz > 14 || n.post + 1 >= POSTS) continue
          for (const side of [-1, 1]) this.set(this.posts, n.post++, side * (edge + 0.6), Math.sin(time * 1.4 + i) * 0.12, pz, 1)
        }
      } else if (m.kind === 'current' && n.strip < this.strips.length) this.current(this.strips[n.strip++]!, m, z, far, time, state === undefined && z >= 0 && Math.abs(engine.lanePosition - m.lane!) < 0.5, width)
    }
    for (let i = n.strip; i < this.strips.length; i++) this.strips[i]!.visible = false
    for (const [mesh, count] of [[this.glints, n.glint], [this.obstacles, n.obstacle], [this.posts, n.post], [this.arches, n.arch]] as const) {
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
    }
    let b = 0
    const offset = (distance * scale) % BUOY_GAP
    for (let l = 1; l < lanes; l++) for (let i = -1; i < 26 && b < BUOYS; i++) {
      this.set(this.buoys, b++, (l - lanes / 2) * width, 0.12 + Math.sin(time * 1.7 + i * 2 + l) * 0.08, offset - i * BUOY_GAP, 1)
    }
    this.buoys.count = b
    this.buoys.instanceMatrix.needsUpdate = true
  }

  private current(mesh: Mesh<PlaneGeometry, ShaderMaterial>, m: Moment, z: number, far: number, time: number, on: boolean, width: number) {
    const length = z - far
    mesh.visible = true
    mesh.position.set(laneX(m.lane!, this.lanes), 0.34, (z + far) / 2)
    mesh.scale.set(width * 0.86, 1, length)
    const u = mesh.material.uniforms
    u.time!.value = time; u.length!.value = length; u.on!.value += ((on ? 1 : 0) - u.on!.value) * 0.1
  }

  dispose() {
    for (const m of [this.glints, this.obstacles, this.posts, this.arches, this.buoys]) { m.geometry.dispose(); m.dispose() }
    this.strips[0]!.geometry.dispose()
    this.strips.forEach(s => s.material.dispose())
    for (const m of [this.lambert, this.bright, this.buoyMaterial]) m.dispose()
  }
}
