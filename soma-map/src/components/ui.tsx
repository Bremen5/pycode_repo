import type { ReactNode } from 'react'

export function Card({ children, className = '', title, kicker, right }: { children: ReactNode; className?: string; title?: ReactNode; kicker?: string; right?: ReactNode }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] ${className}`}>
      {(title || kicker) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-4">
          <div>
            {kicker && <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-700">{kicker}</div>}
            {title && <h3 className="mt-0.5 text-[15px] font-semibold text-slate-900">{title}</h3>}
          </div>
          {right}
        </header>
      )}
      <div className="px-5 pb-5 pt-3">{children}</div>
    </section>
  )
}

export function Badge({ children, tone = 'slate', className = '' }: { children: ReactNode; tone?: 'slate' | 'teal' | 'indigo' | 'amber' | 'rose' | 'navy'; className?: string }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700 ring-slate-200',
    teal: 'bg-teal-50 text-teal-800 ring-teal-200',
    indigo: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
    amber: 'bg-amber-50 text-amber-900 ring-amber-200',
    rose: 'bg-rose-50 text-rose-800 ring-rose-200',
    navy: 'bg-slate-900 text-white ring-slate-900',
  }
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${tones[tone]} ${className}`}>{children}</span>
}

export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return <span className="inline-block shrink-0 rounded-full" style={{ background: color, width: size, height: size }} />
}

export function Meter({ value, max = 5, color = '#0d9488', ghost }: { value: number; max?: number; color?: string; ghost?: number }) {
  return (
    <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100">
      {ghost !== undefined && <div className="absolute inset-y-0 left-0 rounded-full bg-slate-300/70" style={{ width: `${(ghost / max) * 100}%` }} />}
      <div className="absolute inset-y-0 left-0 rounded-full transition-all duration-700" style={{ width: `${(value / max) * 100}%`, background: color }} />
    </div>
  )
}

export function Segmented<T extends string | number>({ options, value, onChange, size = 'md' }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={`rounded-md font-medium transition ${size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'} ${o.value === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const fmt = (n: number) => n.toLocaleString('ja-JP')
export const yen = (n: number) => (n >= 1e8 ? `¥${(n / 1e8).toFixed(2)}億` : `¥${fmt(Math.round(n / 1e4))}万`)
export const timeAgo = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'たった今'
  if (s < 3600) return `${Math.floor(s / 60)}分前`
  if (s < 86400) return `${Math.floor(s / 3600)}時間前`
  return `${Math.floor(s / 86400)}日前`
}
export const dateLabel = (iso: string) => {
  const t = new Date(iso)
  return `${t.getMonth() + 1}/${t.getDate()}`
}
