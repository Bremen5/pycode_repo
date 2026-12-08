import { useLayoutEffect, useRef, useState } from 'react'
import type { DayRecord } from '../data/types'
import { HRV_LOW, LOWER, TRUNK, dayFlags, fmtDate, maxIntensity, BASELINE, WEEKDAY } from '../logic/analytics'

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(800)
  useLayoutEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

type Row = {
  key: string
  label: string
  unit: string
  get: (d: DayRecord) => number
  kind: 'line' | 'bar'
  color: string
  domain: [number, number]
  ref?: { v: number; label: string }
}

const ROWS: Row[] = [
  { key: 'hrv', label: 'HRV', unit: 'ms', get: (d) => d.vitals.hrv, kind: 'line', color: '#3A6FB5', domain: [15, 55], ref: { v: HRV_LOW, label: `基準−1SD ${HRV_LOW}` } },
  { key: 'sleep', label: '深い睡眠', unit: '分', get: (d) => d.vitals.deepSleep, kind: 'bar', color: '#3A6FB5', domain: [0, 100], ref: { v: BASELINE.deepSleep, label: `基準 ${BASELINE.deepSleep}` } },
  { key: 'trunk', label: '体幹の違和感（胸郭・首・顎）', unit: '', get: (d) => maxIntensity(d, TRUNK), kind: 'bar', color: '#256F6E', domain: [0, 5] },
  { key: 'gait', label: '歩行非対称性', unit: '%', get: (d) => d.vitals.asymmetry, kind: 'line', color: '#3A6FB5', domain: [0, 10], ref: { v: 6, label: '6%' } },
  { key: 'lower', label: '下肢の違和感（股関節〜足）', unit: '', get: (d) => maxIntensity(d, LOWER), kind: 'bar', color: '#256F6E', domain: [0, 5] },
]

const ROW_H = 58
const GAP = 14
const LEFT = 8
const AXIS = 30

/** Small multiples on one shared time axis — one measure per panel, never two y-scales. */
export default function Timeline({ days }: { days: DayRecord[] }) {
  const [wrap, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const plotW = Math.max(280, width) - LEFT - 8
  const step = plotW / days.length
  const x = (i: number) => LEFT + step * i + step / 2
  const top = (r: number) => 22 + r * (ROW_H + GAP + 18)
  const height = top(ROWS.length) + AXIS - 18

  const flags = days.map(dayFlags)

  return (
    <div ref={wrap} className="relative select-none">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label="客観バイタルと主観の違和感の日別推移"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
          const i = Math.floor((e.clientX - r.left - LEFT) / step)
          setHover(i >= 0 && i < days.length ? i : null)
        }}
      >
        {/* Co-occurrence highlights span every panel, so the eye reads straight down a day */}
        {flags.map((f, i) =>
          f.length ? (
            <g key={i}>
              {f.includes('autonomic') && <rect x={LEFT + step * i + 1} y={8} width={step - 2} height={height - AXIS - 4} fill="#F6E9D8" rx={3} />}
              {f.includes('load') && (
                <rect x={LEFT + step * i + 1} y={8} width={step - 2} height={height - AXIS - 4} fill="url(#hatch)" rx={3} />
              )}
            </g>
          ) : null,
        )}
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#E3ECF6" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#B9CCE6" strokeWidth="2" />
          </pattern>
        </defs>

        {ROWS.map((row, r) => {
          const y0 = top(r)
          const sy = (v: number) => y0 + ROW_H - ((v - row.domain[0]) / (row.domain[1] - row.domain[0])) * ROW_H
          const vals = days.map(row.get)
          return (
            <g key={row.key}>
              <text x={LEFT} y={y0 - 8} className="fill-ink" fontSize={12.5} fontWeight={500}>
                {row.label}
                {row.unit && <tspan className="fill-ink-3" fontWeight={400}>（{row.unit}）</tspan>}
              </text>
              <line x1={LEFT} x2={LEFT + plotW} y1={y0 + ROW_H} y2={y0 + ROW_H} stroke="#D8E0DF" />
              {row.ref && (
                <g>
                  <line x1={LEFT} x2={LEFT + plotW} y1={sy(row.ref.v)} y2={sy(row.ref.v)} stroke="#9AA8B3" strokeDasharray="3 4" />
                  <text x={LEFT + plotW} y={y0 - 8} textAnchor="end" fontSize={10.5} className="fill-ink-3 num">破線：{row.ref.label}</text>
                </g>
              )}
              {row.kind === 'bar'
                ? vals.map((v, i) => {
                    const bw = Math.max(3, Math.min(14, step - 6))
                    const h = Math.max(0, y0 + ROW_H - sy(v))
                    return v > 0 ? (
                      <path
                        key={i}
                        d={roundTop(x(i) - bw / 2, y0 + ROW_H - h, bw, h, Math.min(3, h))}
                        fill={row.color}
                        opacity={hover === null || hover === i ? 1 : 0.55}
                      />
                    ) : null
                  })
                : (
                  <>
                    <polyline points={vals.map((v, i) => `${x(i)},${sy(v)}`).join(' ')} fill="none" stroke={row.color} strokeWidth={2} strokeLinejoin="round" />
                    {vals.map((v, i) =>
                      i === vals.length - 1 || hover === i ? <circle key={i} cx={x(i)} cy={sy(v)} r={4.5} fill={row.color} stroke="#fff" strokeWidth={2} /> : null,
                    )}
                  </>
                )}
            </g>
          )
        })}

        {/* Care sessions on the shared axis */}
        {days.map((d, i) =>
          d.sessions.length ? <circle key={i} cx={x(i)} cy={height - AXIS + 6} r={3} fill="#7E9B7C" /> : null,
        )}
        {days.map((d, i) =>
          i % Math.ceil(days.length / (width < 600 ? 5 : 10)) === 0 || i === days.length - 1 ? (
            <text key={i} x={x(i)} y={height - 4} textAnchor="middle" fontSize={11} className="fill-ink-3 num">
              {i === days.length - 1 ? '今日' : fmtDate(d.date)}
            </text>
          ) : null,
        )}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={8} y2={height - AXIS} stroke="#13294B" strokeOpacity={0.35} />}
      </svg>

      {hover !== null && (
        <div
          className="pointer-events-none absolute z-10 top-2 w-56 rounded-xl border border-line bg-white/95 p-3 text-[13px] shadow-md"
          style={{ left: Math.min(Math.max(0, x(hover) + 12), width - 230) }}
        >
          <div className="font-medium num">
            {fmtDate(days[hover].date)}（{WEEKDAY[days[hover].date.getDay()]}）
          </div>
          <dl className="mt-1.5 space-y-0.5">
            {ROWS.map((r) => (
              <div key={r.key} className="flex justify-between gap-3">
                <dt className="text-ink-2 truncate">{r.label.replace(/（.*）/, '')}</dt>
                <dd className="num">{r.get(days[hover]) || '—'}{r.unit}</dd>
              </div>
            ))}
          </dl>
          {flags[hover].includes('autonomic') && <p className="mt-2 text-[#8A5413]">HRV低下と体幹の違和感が同じ日に記録</p>}
          {flags[hover].includes('load') && <p className="mt-2 text-vital">歩行の左右差と下肢の違和感が同じ日に記録</p>}
          {days[hover].sessions.length > 0 && <p className="mt-1 text-ink-3">自宅ケア実施</p>}
        </div>
      )}
    </div>
  )
}

function roundTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`
}
