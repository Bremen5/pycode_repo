export default function Sparkline({ values, className, label }: { values: number[]; className?: string; label: string }) {
  const w = 120, h = 32, pad = 4
  const lo = Math.min(...values), hi = Math.max(...values)
  const span = hi - lo || 1
  const xy = values.map((v, i) => [pad + (i * (w - pad * 2)) / (values.length - 1), h - pad - ((v - lo) / span) * (h - pad * 2)])
  const last = xy[xy.length - 1]
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} role="img" aria-label={label}>
      <polyline points={xy.map((p) => p.join(',')).join(' ')} fill="none" stroke="#9FB0BC" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={3} fill="#3A6FB5" stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
