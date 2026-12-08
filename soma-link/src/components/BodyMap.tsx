import { useId } from 'react'
import { BACK_POINTS, FRONT_POINTS, REGIONS, TEXTURES } from '../data/catalog'
import type { RegionId, ScanEntry } from '../data/types'

export const HEAT_RAMP = ['#7DC0B6', '#4FA39A', '#348583', '#246870', '#1A4D5A'] // validated ordinal ramp, levels 1–5

const LIMBS: [number, number][][] = [
  [[60, 94], [48, 168], [42, 238]],
  [[140, 94], [152, 168], [158, 238]],
  [[83, 246], [81, 330], [80, 394]],
  [[117, 246], [119, 330], [120, 394]],
]
const TORSO = 'M70 80 Q100 73 130 80 L146 92 Q141 140 134 188 Q141 214 141 240 Q120 256 100 258 Q80 256 59 240 Q59 214 66 188 Q59 140 54 92 Z'
const pts = (p: [number, number][]) => p.map((x) => x.join(',')).join(' ')

function Silhouette({ fill, stroke, pad = 0 }: { fill: string; stroke: string; pad?: number }) {
  return (
    <g fill={fill} stroke={stroke} strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx={100} cy={38} rx={21 + pad / 2} ry={26 + pad / 2} strokeWidth={pad} />
      <line x1={100} y1={58} x2={100} y2={84} strokeWidth={22 + pad} />
      <path d={TORSO} strokeWidth={pad} />
      {LIMBS.map((l, i) => (
        <polyline key={i} points={pts(l)} fill="none" strokeWidth={(i < 2 ? 19 : 27) + pad} />
      ))}
      <circle cx={41} cy={250} r={9 + pad / 2} strokeWidth={0} />
      <circle cx={159} cy={250} r={9 + pad / 2} strokeWidth={0} />
      <ellipse cx={79} cy={404} rx={12 + pad / 2} ry={7 + pad / 2} strokeWidth={0} />
      <ellipse cx={121} cy={404} rx={12 + pad / 2} ry={7 + pad / 2} strokeWidth={0} />
    </g>
  )
}

interface Props {
  side: 'front' | 'back'
  /** Input mode: current scan entries drawn as sensation contours. */
  entries?: ScanEntry[]
  /** Heat mode: region → level 1–5. */
  heat?: Partial<Record<RegionId, number>>
  selected?: RegionId | null
  onSelect?: (r: RegionId) => void
  className?: string
  compact?: boolean
}

export default function BodyMap({ side, entries = [], heat, selected, onSelect, className, compact }: Props) {
  const uid = useId().replace(/:/g, '')
  const points = side === 'front' ? FRONT_POINTS : BACK_POINTS
  const interactive = !!onSelect

  return (
    <svg viewBox="0 0 200 420" className={className} role="group" aria-label={side === 'front' ? '身体の前面' : '身体の背面'}>
      <defs>
        <mask id={`m${uid}`}>
          <Silhouette fill="#fff" stroke="#fff" pad={2} />
        </mask>
      </defs>
      <Silhouette fill="#C5D1D0" stroke="#C5D1D0" pad={3} />
      <Silhouette fill="#E8EEED" stroke="#E8EEED" />
      {side === 'back' ? (
        <line x1={100} y1={84} x2={100} y2={232} stroke="#C5D1D0" strokeWidth={1.2} strokeDasharray="2 4" />
      ) : (
        <circle cx={100} cy={196} r={1.6} fill="#C5D1D0" />
      )}

      {/* Sensation contours — rings spread with intensity, clipped to the body like a topographic map */}
      <g mask={`url(#m${uid})`}>
        {heat &&
          Object.entries(heat).map(([r, lvl]) => {
            const p = points[r as RegionId]
            if (!p || !lvl) return null
            return (
              <g key={r}>
                {Array.from({ length: lvl }).map((_, k) => (
                  <circle key={k} cx={p[0]} cy={p[1]} r={9 + (lvl - k) * 5} fill={HEAT_RAMP[Math.min(4, k)]} opacity={0.55} />
                ))}
              </g>
            )
          })}
        {entries.map((e) => {
          const p = points[e.region]
          if (!p) return null
          return (
            <g key={e.region} className="contour">
              {Array.from({ length: e.intensity }).map((_, k) => (
                <circle
                  key={k}
                  cx={p[0]}
                  cy={p[1]}
                  r={7 + k * 6}
                  fill="none"
                  stroke={HEAT_RAMP[Math.min(4, e.intensity - 1)]}
                  strokeWidth={k === 0 ? 2.2 : 1.3}
                  opacity={1 - k * 0.16}
                  style={{ animationDelay: `${k * 0.35}s` }}
                />
              ))}
              <circle cx={p[0]} cy={p[1]} r={4} fill={HEAT_RAMP[Math.min(4, e.intensity - 1)]} />
            </g>
          )
        })}
      </g>

      {interactive &&
        (Object.entries(points) as [RegionId, [number, number]][]).map(([r, [x, y]]) => {
          const entry = entries.find((e) => e.region === r)
          const isSel = selected === r
          return (
            <g
              key={r}
              role="button"
              tabIndex={0}
              aria-pressed={isSel}
              aria-label={`${REGIONS[r].name}${entry ? `（${TEXTURES[entry.texture].label}・強度${entry.intensity}）` : ''}`}
              className="hotspot cursor-pointer outline-none"
              onClick={() => onSelect?.(r)}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault()
                  onSelect?.(r)
                }
              }}
            >
              <circle cx={x} cy={y} r={compact ? 12 : 15} fill="transparent" />
              {!entry && <circle cx={x} cy={y} r={3} fill="#9AABB0" />}
              <circle className="ring" cx={x} cy={y} r={isSel ? 11 : 0} fill="none" stroke="#13294B" strokeWidth={1.5} strokeDasharray="3 2.5" />
            </g>
          )
        })}
    </svg>
  )
}
