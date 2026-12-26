import type { Material } from 'three'

/** Shared by every material: x bends the river sideways, y drops the horizon. The course itself stays straight. */
export const bend = { value: [0, 0.00011] as [number, number] }

export const GLSL_BEND = /* glsl */ `
uniform vec2 uBend;
vec4 bendView(vec4 v){ float d=v.z*v.z; v.x+=uBend.x*d; v.y-=uBend.y*d; return v; }
`
export function bendable<T extends Material>(material: T): T {
  material.onBeforeCompile = shader => {
    shader.uniforms.uBend = bend
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_BEND}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition = bendView(mvPosition);\ngl_Position = projectionMatrix * mvPosition;')
  }
  return material
}
/** Winding of the river at a distance along it, in scene units. */
export const windingAt = (z: number) => (Math.sin(z * 0.0042) + 0.6 * Math.sin(z * 0.0097 + 1.3)) * 0.00042
