import { BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial } from 'three'

const COUNT = 90
/** Droplets from the oars, and sparkles when a light is collected. */
export class Spray {
  readonly points: Points
  private pos = new Float32Array(COUNT * 3).fill(-99)
  private col = new Float32Array(COUNT * 3)
  private life = new Float32Array(COUNT)
  private vel = new Float32Array(COUNT * 3)
  private next = 0
  private material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 tint; attribute float life; varying vec3 c; varying float a; void main(){ c=tint; a=life; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(12.,80./-m.z)*(.4+life*.6); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying vec3 c; varying float a; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(c,smoothstep(.5,.2,r)*min(1.,a*1.6)); \n#include <colorspace_fragment>\n }',
  })
  constructor() {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(this.pos, 3))
    g.setAttribute('tint', new BufferAttribute(this.col, 3))
    g.setAttribute('life', new BufferAttribute(this.life, 1))
    this.points = new Points(g, this.material)
    this.points.frustumCulled = false
  }
  burst(x: number, y: number, z: number, color: Color, count: number, power: number) {
    for (let k = 0; k < count; k++) {
      const i = this.next++ % COUNT
      this.pos.set([x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5], i * 3)
      this.vel.set([(Math.random() - 0.5) * power, Math.random() * power, (Math.random() - 0.3) * power], i * 3)
      this.col.set([color.r, color.g, color.b], i * 3)
      this.life[i] = 1
    }
  }
  update(dt: number) {
    for (let i = 0; i < COUNT; i++) {
      if (this.life[i]! <= 0) { this.pos[i * 3 + 1] = -99; continue }
      this.life[i]! -= dt * 1.5
      this.vel[i * 3 + 1]! -= dt * 7
      for (let a = 0; a < 3; a++) this.pos[i * 3 + a]! += this.vel[i * 3 + a]! * dt
    }
    for (const name of ['position', 'tint', 'life']) (this.points.geometry.getAttribute(name) as BufferAttribute).needsUpdate = true
  }
  dispose() { this.points.geometry.dispose(); this.material.dispose() }
}
