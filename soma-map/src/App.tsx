import { useEffect, useRef, useState } from 'react'
import { useAppStore } from './store'
import { CustomerView } from './views/CustomerView'
import { PractitionerView } from './views/PractitionerView'
import { KpiView } from './views/KpiView'

type Tab = 'customer' | 'practitioner' | 'kpi'

const TABS: { id: Tab; label: string; sub: string; icon: string }[] = [
  { id: 'customer', label: '顧客', sub: '感覚入力', icon: '◐' },
  { id: 'practitioner', label: '施術者', sub: '翻訳・記録', icon: '◇' },
  { id: 'kpi', label: 'データ / 投資家KPI', sub: 'Data moat', icon: '▲' },
]

export default function App() {
  const store = useAppStore()
  const [tab, setTab] = useState<Tab>(() => { const h = location.hash.slice(1) as Tab; return TABS.some((t) => t.id === h) ? h : 'customer' })
  const [toast, setToast] = useState<string | null>(null)
  const prev = useRef({ maps: store.state.maps.length, fb: store.state.feedback.length })

  const [armReset, setArmReset] = useState(false)
  useEffect(() => { if (!armReset) return; const t = setTimeout(() => setArmReset(false), 3000); return () => clearTimeout(t) }, [armReset])
  useEffect(() => {
    try { history.replaceState(null, '', `#${tab}`) } catch { /* sandboxed */ }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [tab])
  useEffect(() => {
    const onHash = () => { const h = location.hash.slice(1) as Tab; if (TABS.some((t) => t.id === h)) setTab(h) }
    window.addEventListener('hashchange', onHash); return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // Toast on cross-view events
  useEffect(() => {
    const { maps, feedback, lastUpdate } = store.state
    if (maps.length > prev.current.maps) setToast('感覚マップを送信 → 施術者ブリーフィングを生成しました')
    else if (feedback.length > prev.current.fb && lastUpdate) setToast(`施術後フィードバック −${lastUpdate.reduction}% → 学習サンプル +${lastUpdate.samples}`)
    prev.current = { maps: maps.length, fb: feedback.length }
  }, [store.state])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t) }, [toast])

  const pending = store.state.maps.some((m) => m.status === 'submitted')

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
              <circle cx="16" cy="16" r="15" fill="none" stroke="#334155" />
              <circle cx="16" cy="16" r="10" fill="none" stroke="#14b8a6" strokeDasharray="3 3" />
              <circle cx="16" cy="16" r="4.5" fill="#14b8a6" />
            </svg>
            <div className="leading-tight">
              <div className="text-[15px] font-semibold tracking-[0.12em]">SOMA-MAP</div>
              <div className="text-[10px] tracking-wider text-slate-400">Somatic OS — 言葉にならない身体感覚を、データに。</div>
            </div>
          </div>

          <nav className="order-3 flex w-full gap-1 rounded-xl bg-slate-900 p-1 sm:order-none sm:w-auto">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`relative flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm transition sm:flex-none ${tab === t.id ? 'bg-white text-slate-900 shadow' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}>
                <span className={tab === t.id ? 'text-teal-600' : 'text-slate-500'}>{t.icon}</span>
                <span className="font-medium">{t.label}</span>
                <span className={`hidden text-[11px] lg:inline ${tab === t.id ? 'text-slate-400' : 'text-slate-500'}`}>{t.sub}</span>
                {t.id === 'practitioner' && pending && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400" />}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3 text-[11px] text-slate-400">
            <span className="hidden items-center gap-1.5 md:flex"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-400" />Demo mode・データはブラウザに保存</span>
            <button onClick={() => { if (armReset) { store.reset(); setTab('customer'); setArmReset(false); setToast('デモデータを初期状態に戻しました') } else setArmReset(true) }}
              className={`rounded-md border px-2 py-1 transition ${armReset ? 'border-amber-400 bg-amber-400 text-slate-900' : 'border-slate-700 hover:border-slate-500 hover:text-white'}`}>{armReset ? 'もう一度押すとリセット' : 'リセット'}</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div key={tab} className="rise">
          {tab === 'customer' && <CustomerView store={store} go={setTab} />}
          {tab === 'practitioner' && <PractitionerView store={store} go={setTab} />}
          {tab === 'kpi' && <KpiView store={store} />}
        </div>
      </main>

      <footer className="mx-auto max-w-7xl px-6 pb-8 text-[10px] text-slate-400">
        ※ 本画面は投資家・事業提携向けデモ用モックです。数値・事例・店舗名はすべて架空のサンプルデータであり、医療的な診断・治療を提供するものではありません。
      </footer>

      {toast && (
        <div className="rise fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-2xl ring-1 ring-teal-500/40">
          <span className="mr-2 text-teal-400">●</span>{toast}
        </div>
      )}
    </div>
  )
}
