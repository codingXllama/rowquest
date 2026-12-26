import { useId } from 'react'
import type { World } from '../../content/worlds'

/** A small drawn view of a world, made from the same palette as its 3D scenery. */
export function Landscape({ world, className = '' }: { world: World; className?: string }) {
  const id = useId()
  const { ridge, ground, water, card, relief } = world
  const peak = (n: number, h: number, base: number) => Array.from({ length: n * 2 + 1 }, (_, i) => `${(i * 400) / (n * 2)} ${base - (i % 2 ? h * (0.7 + ((i * 7) % 5) / 9) : h * 0.18)}`)
  const sharp = ridge.sharp > 0.5
  const line = (p: string[]) => (sharp ? `L${p.join('L')}` : p.slice(1).map((q, i) => { const [x, y] = q.split(' ').map(Number), [a, b] = p[i]!.split(' ').map(Number); return `C${(a! + x!) / 2} ${b} ${(a! + x!) / 2} ${y} ${x} ${y}` }).join(''))
  const range = (n: number, h: number, base: number) => { const p = peak(n, h, base); return `M0 ${base + 60}L${p[0]}${line(p)}L400 ${base + 60}Z` }
  const wall = 26 + Math.min(80, relief.height * 1.7)
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x2="0" y2="1"><stop stopColor={card.sky[0]} /><stop offset="1" stopColor={card.sky[1]} /></linearGradient>
        <linearGradient id={`${id}w`} x2="0" y2="1"><stop stopColor={water.shallow} /><stop offset="1" stopColor={water.deep} /></linearGradient>
      </defs>
      <rect width="400" height="240" fill={`url(#${id}s)`} />
      <circle cx="262" cy="84" r="21" fill="#fff6dc" opacity=".95" />
      <path d={range(4, ridge.height * 1.15, 140)} fill={ridge.color} opacity=".55" />
      <path d={range(3, ridge.height * 0.75, 146)} fill={ridge.color} />
      <rect y="144" width="400" height="96" fill={`url(#${id}w)`} />
      <path d={`M0 ${150 - wall}C60 ${150 - wall * 0.9} 92 ${150 - wall * 0.3} 168 148C120 164 70 190 0 226Z`} fill={ground[2]} />
      <path d={`M0 ${170 - wall * 0.5}C50 ${168 - wall * 0.4} 90 150 168 148C120 164 70 190 0 226Z`} fill={ground[1]} />
      <path d={`M400 ${152 - wall * 0.9}C340 ${152 - wall * 0.7} 310 ${150 - wall * 0.2} 236 148C290 160 345 184 400 214Z`} fill={ground[2]} />
      <path d={`M400 ${170 - wall * 0.4}C350 ${166 - wall * 0.3} 300 150 236 148C290 160 345 184 400 214Z`} fill={ground[1]} />
      <path d="M0 226C70 190 120 164 168 148L176 148C130 168 84 196 0 238ZM400 214C345 184 290 160 236 148L230 148C284 164 336 190 400 226Z" fill={ground[0]} />
      {[[46, 168, 1.5], [88, 158, 1.05], [352, 162, 1.35], [312, 154, 0.95], [120, 152, 0.7]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><Plant world={world} /></g>)}
      <path d="M170 176h52M190 190h70M150 206h60M214 220h74" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".45" />
      <path d="M178 197q22 10 44 0l-6 10q-16 6-32 0z" fill="#ffd166" /><path d="M190 200l-24 12M210 200l24 12" stroke="#fff8e6" strokeWidth="2.4" strokeLinecap="round" /><circle cx="200" cy="189" r="4" fill="#0c282f" /><path d="M195 200q5-12 10 0z" fill="#0c282f" />
    </svg>
  )
}

function Plant({ world }: { world: World }) {
  const main = world.props[0]!
  const leaf = main.tint ?? { blossom: '#f4b3c6', broadleaf: '#3f8f4c', palm: '#3f9150', pine: '#2c6249' }[main.kind as string]
  switch (main.kind) {
    case 'palm': return <><path d="M0 0q4-18 2-32" stroke="#8a653f" strokeWidth="4" fill="none" /><path d="M2-32q-16-10-24 4q12-6 24-4q-8-16 6-20q-4 10-6 20q14-12 24-2q-12-2-24 2q16 2 18 14q-8-10-18-14q-8 4-10 14q-2-8 10-14z" fill={leaf} /></>
    case 'pine': return <path d="M0-44l9 16h-5l8 13h-5l8 14H-15l8-14h-5l8-13h-5z" fill={leaf} />
    case 'iceberg': return <path d="M-20 0l6-22 10 6 8-22 14 24 4 14z" fill="#eefaff" />
    case 'tower': return <><path d="M-7 0v-52l7-10 7 10v52z" fill="#c9dce4" /><path d="M-7-14h14M-7-28h14M-7-42h14" stroke="#36c9c0" strokeWidth="2" /></>
    case 'pillar': return <path d="M-14 0l5-30-4-8 4-18h16l4 18-4 8 6 30z" fill="#a94f36" />
    case 'cypress': return <path d="M0-48q12 30 5 46h-10q-7-16 5-46z" fill="#2f6444" />
    default: return <><path d="M0 0v-18" stroke="#70503a" strokeWidth="4" /><circle cx="-7" cy="-22" r="10" fill={leaf} /><circle cx="7" cy="-22" r="11" fill={leaf} /><circle cx="0" cy="-32" r="12" fill={leaf} /></>
  }
}
