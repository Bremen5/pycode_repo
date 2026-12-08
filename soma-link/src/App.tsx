import { useEffect } from 'react'
import { useStore, PLATFORM_BASE_RECORDS, type View } from './state/store'
import Home from './views/Home'
import Care from './views/Care'
import Report from './views/Report'
import Insights from './views/Insights'

const NAV: { id: View; label: string; short: string; icon: JSX.Element }[] = [
  {
    id: 'home', label: '今日のからだ', short: '今日',
    icon: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" />,
  },
  {
    id: 'care', label: 'Somaticケア', short: 'ケア',
    icon: <path d="M12 4c-2.5 3-6 4-6 8a6 6 0 0 0 12 0c0-4-3.5-5-6-8Zm0 6c1 1.3 2.5 2 2.5 3.5a2.5 2.5 0 0 1-5 0C9.5 12 11 11.3 12 10Z" />,
  },
  {
    id: 'report', label: '診察室レポート', short: 'レポート',
    icon: <path d="M7 3h7l5 5v13H7V3Zm7 1.5V9h4.5M9.5 13h7M9.5 16.5h7M9.5 9.5h2.5" fill="none" strokeWidth="1.7" stroke="currentColor" />,
  },
  {
    id: 'insights', label: '事業インサイト', short: 'インサイト',
    icon: <path d="M4 20V10m5.3 10V4m5.4 16v-7m5.3 7V8" fill="none" strokeWidth="2" strokeLinecap="round" stroke="currentColor" />,
  },
]

export default function App() {
  const { state, dispatch } = useStore()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [state.view])

  useEffect(() => {
    if (!state.lastEvent) return
    const t = setTimeout(() => dispatch({ type: 'dismissEvent' }), 6000)
    return () => clearTimeout(t)
  }, [state.lastEvent, dispatch])

  return (
    <div className="min-h-screen lg:pl-[248px]">
      {/* Side rail (desktop) */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] flex-col border-r border-line bg-[#F7F9F8] px-5 py-7">
        <Wordmark />
        <nav className="mt-10 flex flex-col gap-1" aria-label="メイン">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => dispatch({ type: 'nav', view: n.id })}
              aria-current={state.view === n.id ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 h-11 text-[15px] text-left transition-colors ${
                state.view === n.id ? 'bg-white text-ink font-medium border border-line' : 'text-ink-2 hover:bg-white/60 border border-transparent'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden>{n.icon}</svg>
              {n.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-4 text-[13px] text-ink-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sage" aria-hidden />
            ヘルスケアと同期済み（6分前）
          </div>
          <div>
            <div>プラットフォーム蓄積レコード</div>
            <div key={state.addedRecords} className="num count-tick text-ink text-lg font-medium">
              {(PLATFORM_BASE_RECORDS + state.addedRecords).toLocaleString()}
            </div>
          </div>
          <p className="leading-relaxed">本アプリは診断・治療を目的としない、体感の記録・共有ツールのモックです。</p>
        </div>
      </aside>

      {/* Top bar (mobile) */}
      <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper/90 backdrop-blur px-4 h-14">
        <Wordmark />
        <span className="flex items-center gap-1.5 text-xs text-ink-3">
          <span className="h-2 w-2 rounded-full bg-sage" aria-hidden />同期済み
        </span>
      </header>

      <main className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10 pt-6 lg:pt-10 pb-28 lg:pb-16">
        {state.view === 'home' && <Home />}
        {state.view === 'care' && <Care />}
        {state.view === 'report' && <Report />}
        {state.view === 'insights' && <Insights />}
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-4 border-t border-line bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]" aria-label="メイン">
        {NAV.map((n) => (
          <button
            key={n.id}
            onClick={() => dispatch({ type: 'nav', view: n.id })}
            aria-current={state.view === n.id ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 h-16 text-[11px] ${state.view === n.id ? 'text-ink font-medium' : 'text-ink-3'}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>{n.icon}</svg>
            {n.short}
          </button>
        ))}
      </nav>

      {state.lastEvent && (
        <div role="status" className="sheet-in fixed z-40 bottom-20 lg:bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 rounded-full bg-ink text-white pl-5 pr-2 h-12 shadow-lg text-sm whitespace-nowrap">
          {state.lastEvent.text}
          {state.view !== 'report' && (
            <button className="rounded-full bg-white/15 hover:bg-white/25 px-4 h-8" onClick={() => dispatch({ type: 'nav', view: 'report' })}>
              レポートを開く
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <circle cx="16" cy="16" r="14.5" fill="none" stroke="#13294B" strokeWidth="1.4" />
        <circle cx="16" cy="16" r="9.5" fill="none" stroke="#348583" strokeWidth="1.4" />
        <circle cx="16" cy="16" r="4.5" fill="#256F6E" />
      </svg>
      <div className="leading-tight">
        <div className="num font-semibold tracking-[0.14em] text-[15px]">SOMA-LINK</div>
        <div className="text-[11px] text-ink-3">からだの声を、診察室へ</div>
      </div>
    </div>
  )
}
