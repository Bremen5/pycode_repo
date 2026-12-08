import { type Mark, type RegionId, type Side, REGIONS, TEXTURES } from '../data'

export type View = 'front' | 'back'

// Hotspots are defined in viewer coordinates: x < 100 = viewer's left.
// Front view: viewer's left = client's RIGHT. Back view: viewer's left = client's LEFT.
const HOTSPOTS: Record<View, { region: RegionId; x: number; y: number }[]> = {
  front: [
    { region: 'neck', x: 91, y: 70 },
    { region: 'thorax', x: 84, y: 118 },
    { region: 'lumbar', x: 88, y: 178 },
    { region: 'hip', x: 82, y: 236 },
    { region: 'thigh', x: 84, y: 292 },
    { region: 'calf', x: 85, y: 410 },
  ],
  back: [
    { region: 'neck', x: 92, y: 66 },
    { region: 'upperTrap', x: 76, y: 86 },
    { region: 'scapula', x: 81, y: 118 },
    { region: 'lumbar', x: 89, y: 186 },
    { region: 'pelvis', x: 85, y: 226 },
    { region: 'thigh', x: 85, y: 292 },
    { region: 'calf', x: 86, y: 368 },
  ],
}

const sideFor = (view: View, viewerLeft: boolean): Side => (view === 'front' ? (viewerLeft ? 'R' : 'L') : viewerLeft ? 'L' : 'R')

function points(view: View, region: RegionId, side: Side) {
  const h = HOTSPOTS[view].find((p) => p.region === region)
  if (!h) return []
  const left = { x: h.x, y: h.y }
  const right = { x: 200 - h.x, y: h.y }
  if (side === 'C') return [left, right]
  return [sideFor(view, true) === side ? left : right]
}

export function regionVisible(view: View, region: RegionId) {
  return HOTSPOTS[view].some((p) => p.region === region)
}

function Silhouette() {
  const fill = '#e2e8f0'
  const stroke = '#cbd5e1'
  return (
    <g>
      <ellipse cx="100" cy="34" rx="19" ry="23" fill={fill} stroke={stroke} />
      <rect x="90" y="52" width="20" height="24" rx="6" fill={fill} stroke={stroke} />
      {/* arms */}
      <path d="M62,88 Q50,140 47,196 Q45,226 43,252" stroke={stroke} strokeWidth="19" strokeLinecap="round" fill="none" />
      <path d="M62,88 Q50,140 47,196 Q45,226 43,252" stroke={fill} strokeWidth="17" strokeLinecap="round" fill="none" />
      <path d="M138,88 Q150,140 153,196 Q155,226 157,252" stroke={stroke} strokeWidth="19" strokeLinecap="round" fill="none" />
      <path d="M138,88 Q150,140 153,196 Q155,226 157,252" stroke={fill} strokeWidth="17" strokeLinecap="round" fill="none" />
      {/* legs */}
      {[[86, 84, 86], [114, 116, 114]].map(([a, b, c], i) => (
        <g key={i}>
          <path d={`M${a},240 L${b},330 L${c},428`} stroke={stroke} strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d={`M${a},240 L${b},330 L${c},428`} stroke={fill} strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      ))}
      {/* torso */}
      <path d="M60,90 Q62,76 78,74 L122,74 Q138,76 140,90 L135,150 Q127,178 126,196 Q133,220 133,250 L67,250 Q67,220 74,196 Q73,178 65,150 Z" fill={fill} stroke={stroke} />
    </g>
  )
}

export function BodyMap({
  view, marks, selected, onSelect, readOnly = false, compact = false,
}: {
  view: View
  marks: Mark[]
  selected?: { region: RegionId; side: Side } | null
  onSelect?: (region: RegionId, side: Side) => void
  readOnly?: boolean
  compact?: boolean
}) {
  return (
    <svg viewBox="0 0 200 440" className={`mx-auto block h-auto w-full ${compact ? 'max-w-[180px]' : 'max-w-[280px]'}`} role="img" aria-label={`身体マップ（${view === 'front' ? '前面' : '背面'}）`}>
      <defs>
        <radialGradient id="glow">
          <stop offset="0%" stopColor="white" stopOpacity="0.5" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Silhouette />
      {view === 'back' && <path d="M100,78 L100,240" stroke="#cbd5e1" strokeDasharray="3 4" />}
      <text x="10" y="20" fontSize="10" fill="#94a3b8" fontWeight="600">{view === 'front' ? '右 R' : '左 L'}</text>
      <text x="190" y="20" fontSize="10" fill="#94a3b8" fontWeight="600" textAnchor="end">{view === 'front' ? 'L 左' : 'R 右'}</text>

      {/* marks */}
      {marks.flatMap((m) =>
        points(view, m.region, m.side).map((p, i) => {
          const color = TEXTURES[m.textures[0]]?.color ?? '#0d9488'
          const r = 6 + m.intensity * 2.4
          return (
            <g key={m.id + i} style={{ pointerEvents: 'none' }}>
              <circle cx={p.x} cy={p.y} r={r + 6} fill={color} opacity={0.14} />
              <circle cx={p.x} cy={p.y} r={r} fill={color} opacity={0.55} stroke="white" strokeWidth="2" />
              {m.depth === 'deep' && <circle cx={p.x} cy={p.y} r={r * 0.45} fill="white" opacity={0.9} />}
              {m.depth === 'middle' && <circle cx={p.x} cy={p.y} r={r * 0.45} fill="none" stroke="white" strokeWidth="1.5" />}
              {m.textures.length > 1 && <circle cx={p.x} cy={p.y} r={r + 2.5} fill="none" stroke={TEXTURES[m.textures[1]].color} strokeWidth="2" strokeDasharray="3 2" />}
            </g>
          )
        }),
      )}

      {/* hotspots */}
      {!readOnly && HOTSPOTS[view].flatMap((h) =>
        [true, false].map((viewerLeft) => {
          const x = viewerLeft ? h.x : 200 - h.x
          const side = sideFor(view, viewerLeft)
          const isSel = selected && selected.region === h.region && (selected.side === side || selected.side === 'C')
          return (
            <g key={h.region + side} className="cursor-pointer" onClick={() => onSelect?.(h.region, side)}>
              <title>{`${side === 'R' ? '右' : '左'}${REGIONS[h.region].label}`}</title>
              {isSel && <circle cx={x} cy={h.y} r="9" fill="none" stroke="#0d9488" strokeWidth="2" className="pulse-ring" />}
              <circle cx={x} cy={h.y} r="13" fill="transparent" />
              <circle cx={x} cy={h.y} r={isSel ? 5 : 3.5} fill={isSel ? '#0d9488' : 'white'} stroke={isSel ? 'white' : '#64748b'} strokeWidth="1.5" className="transition-all" />
            </g>
          )
        }),
      )}
    </svg>
  )
}

export function DepthLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
      <span className="flex items-center gap-1.5"><svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="#64748b" opacity=".6" /></svg>表層</span>
      <span className="flex items-center gap-1.5"><svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="#64748b" opacity=".6" /><circle cx="7" cy="7" r="2.7" fill="none" stroke="white" strokeWidth="1.3" /></svg>中間層</span>
      <span className="flex items-center gap-1.5"><svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="#64748b" opacity=".6" /><circle cx="7" cy="7" r="2.7" fill="white" /></svg>深層</span>
      <span className="flex items-center gap-1.5"><svg width="14" height="14"><circle cx="7" cy="7" r="5.5" fill="none" stroke="#64748b" strokeWidth="1.5" strokeDasharray="3 2" /></svg>複合質感</span>
      <span>円の大きさ＝強度</span>
    </div>
  )
}
