import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { BadgeCheck, Star, X } from 'lucide-react'
import type { Rank, Therapist } from '../data/types'
import { hourLabel } from '../lib/format'

type Variant = 'primary' | 'quiet' | 'ghost' | 'plum' | 'danger'

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  const v: Record<Variant, string> = {
    primary: 'bg-euca text-white hover:bg-[#0B5A49] shadow-[0_1px_0_rgba(255,255,255,.15)_inset]',
    quiet: 'bg-surface text-ink border border-line hover:border-ink-faint',
    ghost: 'text-ink-soft hover:bg-line-soft',
    plum: 'bg-plum text-white hover:bg-plum-ink',
    danger: 'text-rose border border-rose/30 hover:bg-rose-tint',
  }
  const s = { sm: 'h-8 px-3 text-[13px]', md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-[15px]' }[size]
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${v[variant]} ${s} ${className}`}
      {...rest}
    />
  )
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-8 rounded-full border px-3 text-[13px] transition-colors ${
        active ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink-soft hover:border-ink-faint hover:text-ink'
      }`}
    >
      {children}
    </button>
  )
}

export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'euca' | 'amber' | 'plum' | 'rose' }) {
  const t = {
    neutral: 'bg-line-soft text-ink-soft',
    euca: 'bg-euca-tint text-euca',
    amber: 'bg-amber-tint text-amber-ink',
    plum: 'bg-plum-tint text-plum-ink',
    rose: 'bg-rose-tint text-rose',
  }[tone]
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] leading-5 font-medium ${t}`}>{children}</span>
}

/** 施術ランク：S/A/B を濃淡の異なる印章風バッジで */
export function RankMark({ rank, size = 'md' }: { rank: Rank; size?: 'sm' | 'md' }) {
  const style = {
    S: 'bg-ink text-[#F3D9A4] border-ink',
    A: 'bg-euca-tint text-euca border-euca/30',
    B: 'bg-surface text-ink-soft border-line',
  }[rank]
  const dim = size === 'sm' ? 'h-6 w-6 text-[12px]' : 'h-8 w-8 text-[15px]'
  return (
    <span className={`inline-grid place-items-center rounded-md border font-display font-bold ${style} ${dim}`} aria-label={`ランク${rank}`}>
      {rank}
    </span>
  )
}

export function Certified({ date }: { date?: string }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-euca">
      <BadgeCheck size={14} strokeWidth={2.2} aria-hidden />
      実技審査済{date ? `（${date.replace('-', '年')}月）` : ''}
    </span>
  )
}

export function Avatar({ t, size = 40 }: { t: Pick<Therapist, 'name' | 'tone'>; size?: number }) {
  const initial = t.name.replace(/[・\s]/g, '').slice(0, 1)
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center rounded-full font-display font-bold text-white"
      style={{ width: size, height: size, background: t.tone, fontSize: size * 0.42 }}
    >
      {initial}
    </span>
  )
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`評価 ${value}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-amber text-amber' : 'text-line'} aria-hidden />
      ))}
    </span>
  )
}

export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="評価">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i}つ星`}
          onClick={() => onChange(i)}
          className="p-0.5"
        >
          <Star size={28} className={i <= value ? 'fill-amber text-amber' : 'text-line'} />
        </button>
      ))}
    </div>
  )
}

/** 求める圧の強さ：5段階のセグメント */
export function PressureMeter({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={`h-2.5 rounded-sm ${i <= value ? 'bg-ink' : 'bg-line'}`}
            style={{ width: 10 + i * 4 }}
          />
        ))}
      </div>
      <span className="text-sm text-ink">{label}</span>
    </div>
  )
}

/**
 * 1日の営業時間軸（10時〜翌3時）上に勤務帯を置くバー。
 * サロンの「ベッドが空く時間」を一目で比較できる、このプロダクト固有の表現。
 */
export const AXIS_START = 10
export const AXIS_END = 27
export function DayBand({ start, end, tone = 'euca', compact = false }: { start: number; end: number; tone?: 'euca' | 'amber' | 'plum'; compact?: boolean }) {
  const span = AXIS_END - AXIS_START
  const left = ((start - AXIS_START) / span) * 100
  const width = ((end - start) / span) * 100
  const fill = { euca: 'bg-euca', amber: 'bg-amber', plum: 'bg-plum' }[tone]
  return (
    <div className="w-full" aria-label={`${hourLabel(start)}から${hourLabel(end)}`}>
      <div className={`relative ${compact ? 'h-2' : 'h-3'} rounded-full bg-line-soft`}>
        {[12, 15, 18, 21, 24].map((h) => (
          <span key={h} className="absolute top-0 h-full w-px bg-surface" style={{ left: `${((h - AXIS_START) / span) * 100}%` }} />
        ))}
        <span className={`absolute top-0 h-full rounded-full ${fill}`} style={{ left: `${left}%`, width: `${width}%` }} />
      </div>
      {!compact && (
        <div className="relative mt-1 h-3 text-[10px] text-ink-faint num">
          {[12, 18, 24].map((h) => (
            <span key={h} className="absolute -translate-x-1/2" style={{ left: `${((h - AXIS_START) / span) * 100}%` }}>
              {h === 24 ? '0時' : `${h}時`}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
  labelledBy,
}: {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  wide?: boolean
  labelledBy?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="anim-fade absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        aria-labelledby={labelledBy}
        className={`anim-sheet thin-scroll relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-surface shadow-[0_24px_60px_-20px_rgba(21,48,42,.45)] outline-none sm:rounded-2xl ${
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'
        }`}
      >
        <button
          onClick={onClose}
          aria-label="閉じる"
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-surface/80 text-ink-soft backdrop-blur hover:bg-line-soft"
        >
          <X size={18} />
        </button>
        {children}
      </div>
    </div>
  )
}

/** 数値の変化をなめらかに見せる（数値が「跳ね上がる」演出） */
export function useCountUp(target: number, initial?: number, duration = 1100) {
  const [v, setV] = useState(initial ?? target)
  const from = useRef(initial ?? target)
  useEffect(() => {
    const start = from.current
    if (start === target) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      from.current = target
      setV(target)
      return
    }
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const e = 1 - Math.pow(1 - p, 3)
      setV(start + (target - start) * e)
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      from.current = target
    }
  }, [target, duration])
  return v
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 className="font-display text-[19px] font-bold tracking-wide text-ink">{children}</h2>
      {aside}
    </div>
  )
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line-soft bg-surface ${className}`}>{children}</section>
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center">
      <p className="font-medium text-ink">{title}</p>
      {body && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
