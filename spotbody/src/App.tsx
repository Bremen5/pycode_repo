import { RotateCcw, Sparkles } from 'lucide-react'
import { useEffect } from 'react'
import { salons, therapists } from './data/seed'
import type { Role, Toast } from './data/types'
import { yen } from './lib/format'
import { useStore } from './store'
import { OpsView } from './views/OpsView'
import { SalonView } from './views/SalonView'
import { TherapistView } from './views/TherapistView'

const ROLES: { key: Role; label: string; sub: string }[] = [
  { key: 'therapist', label: 'セラピスト', sub: '働く人' },
  { key: 'salon', label: 'サロン', sub: '店舗・オーナー' },
  { key: 'ops', label: '運営', sub: '事業KPI' },
]

export default function App() {
  const { state, dispatch } = useStore()
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-white">
        <div className="grain">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
            <Brand />
            <nav aria-label="表示ロール" className="order-3 flex w-full rounded-xl bg-white/8 p-1 sm:order-none sm:w-auto">
              {ROLES.map((r) => {
                const active = state.role === r.key
                return (
                  <button
                    key={r.key}
                    onClick={() => dispatch({ type: 'role', role: r.key })}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex flex-1 items-baseline justify-center gap-1.5 rounded-lg px-4 py-1.5 text-sm transition-colors sm:flex-none ${
                      active ? 'bg-surface text-ink' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <span className="font-medium">{r.label}</span>
                    <span className={`hidden text-[11px] md:inline ${active ? 'text-ink-faint' : 'text-white/45'}`}>{r.sub}</span>
                    {r.key === 'ops' && state.opsUnseen > 0 && (
                      <span className="anim-bump absolute -right-2 -top-2 rounded-full bg-[#E2B56B] px-1.5 py-px text-[11px] font-bold text-ink num">
                        +{yen(state.opsUnseen)}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <PersonaSelect />
              <button
                onClick={() => {
                  if (confirm('デモデータを初期状態に戻しますか？')) dispatch({ type: 'reset' })
                }}
                className="grid h-9 w-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
                title="デモを初期状態に戻す"
                aria-label="デモを初期状態に戻す"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-4 pb-24 pt-6 sm:px-6">
        {state.role === 'therapist' && <TherapistView />}
        {state.role === 'salon' && <SalonView />}
        {state.role === 'ops' && <OpsView />}
      </main>

      <Toasts />
    </div>
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#ffffff" fillOpacity=".08" />
        <path d="M8.5 20.5c3.2-7.4 11.8-7.4 15 0" stroke="#7FD1BC" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <circle cx="16" cy="10.5" r="2.7" fill="#E2B56B" />
      </svg>
      <div className="leading-tight">
        <div className="font-display text-[19px] font-bold tracking-wide">SpotBody</div>
        <div className="text-[10.5px] text-white/55">手技でつながる、リラクゼーションのスポットワーク</div>
      </div>
    </div>
  )
}

function PersonaSelect() {
  const { state, dispatch } = useStore()
  if (state.role === 'ops') {
    return <span className="hidden rounded-lg bg-white/8 px-3 py-1.5 text-[13px] text-white/75 sm:inline">SpotBody 運営チーム</span>
  }
  const isT = state.role === 'therapist'
  return (
    <label className="flex items-center gap-2 text-[13px] text-white/60">
      <span className="hidden lg:inline">{isT ? 'ログイン中のセラピスト' : 'ログイン中の店舗'}</span>
      <select
        value={isT ? state.therapistId : state.salonId}
        onChange={(e) =>
          dispatch({ type: 'persona', ...(isT ? { therapistId: e.target.value } : { salonId: e.target.value }) })
        }
        className="h-9 max-w-[200px] rounded-lg border border-white/15 bg-white/8 px-2 text-[13px] text-white outline-none focus:border-white/40 [&>option]:text-ink"
      >
        {isT
          ? therapists.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}（{t.gender === 'female' ? '女性' : '男性'}・歴{t.years}年）
              </option>
            ))
          : salons.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
      </select>
    </label>
  )
}

function Toasts() {
  const { state } = useStore()
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 left-4 z-[60] flex flex-col items-end gap-2 sm:left-auto" aria-live="polite">
      {state.toasts.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </div>
  )
}

function ToastItem({ t }: { t: Toast }) {
  const { dispatch } = useStore()
  useEffect(() => {
    const id = setTimeout(() => dispatch({ type: 'toast-dismiss', id: t.id }), t.tone === 'money' ? 6500 : 4500)
    return () => clearTimeout(id)
  }, [t, dispatch])
  const money = t.tone === 'money'
  return (
    <div
      className={`anim-rise pointer-events-auto w-full max-w-sm rounded-xl border px-4 py-3 shadow-[0_12px_32px_-12px_rgba(21,48,42,.35)] ${
        money ? 'border-plum/30 bg-ink text-white' : 'border-line bg-surface text-ink'
      }`}
      role="status"
    >
      <div className="flex items-start gap-2">
        {money && <Sparkles size={16} className="mt-0.5 shrink-0 text-[#E2B56B]" aria-hidden />}
        <div>
          <p className="text-sm font-bold">{t.title}</p>
          {t.body && <p className={`mt-0.5 text-[13px] leading-relaxed ${money ? 'text-white/70' : 'text-ink-soft'}`}>{t.body}</p>}
        </div>
      </div>
    </div>
  )
}
