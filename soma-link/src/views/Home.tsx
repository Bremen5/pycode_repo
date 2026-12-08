import { useRef, useState } from 'react'
import BodyMap, { HEAT_RAMP } from '../components/BodyMap'
import Sparkline from '../components/Sparkline'
import { REGIONS, TEXTURES, TEXTURE_ORDER, VITAL_PROFILES } from '../data/catalog'
import type { RegionId, TextureId, Vitals, VitalsMode } from '../data/types'
import { BASELINE, WEEKDAY } from '../logic/analytics'
import { buildPlan } from '../logic/prescribe'
import { useStore } from '../state/store'

const VITAL_DEFS: { key: keyof Vitals; label: string; unit: string; fmt: (v: number) => string; lowIsOff: boolean; tol: number }[] = [
  { key: 'hrv', label: '心拍変動（HRV）', unit: 'ms', fmt: (v) => String(v), lowIsOff: true, tol: 0.2 },
  { key: 'rhr', label: '安静時心拍数', unit: 'bpm', fmt: (v) => String(v), lowIsOff: false, tol: 0.1 },
  { key: 'deepSleep', label: '深い睡眠', unit: '分', fmt: (v) => String(v), lowIsOff: true, tol: 0.25 },
  { key: 'steps', label: '歩数', unit: '歩', fmt: (v) => v.toLocaleString(), lowIsOff: false, tol: 0.6 },
  { key: 'asymmetry', label: '歩行非対称性', unit: '%', fmt: (v) => v.toFixed(1), lowIsOff: false, tol: 0.8 },
]

export default function Home() {
  const { state, dispatch, days } = useStore()
  const vitals = VITAL_PROFILES[state.mode].vitals
  const today = days[days.length - 1].date
  const plan = buildPlan(state.mode, vitals, state.scan)

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-ink-3 num">
            {today.getFullYear()}年{today.getMonth() + 1}月{today.getDate()}日（{WEEKDAY[today.getDay()]}）
          </p>
          <h1 className="mt-1 text-[28px] lg:text-[34px] font-bold leading-tight tracking-[0.01em]">今日のからだを、10秒で記録する</h1>
        </div>
        <div>
          <div className="mb-1.5 text-xs text-ink-3">デモ用：ヘルスケアのデータを切り替え</div>
          <div className="seg" role="group" aria-label="バイタル状態の切り替え">
            {(['autonomic', 'overload', 'steady'] as VitalsMode[]).map((m) => (
              <button key={m} aria-pressed={state.mode === m} onClick={() => dispatch({ type: 'mode', mode: m })}>
                {VITAL_PROFILES[m].label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section aria-labelledby="vitals-h">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4">
          <h2 id="vitals-h" className="h-section">Apple ヘルスケアから</h2>
          <p className="caption">{VITAL_PROFILES[state.mode].caption}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {VITAL_DEFS.map((d) => {
            const v = vitals[d.key]
            const base = BASELINE[d.key]
            const diff = (v - base) / base
            const off = d.lowIsOff ? diff < -d.tol : diff > d.tol
            const series = days.slice(-7).map((x) => x.vitals[d.key])
            return (
              <div key={d.key} className="panel p-4">
                <div className="text-[13px] text-ink-2">{d.label}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="num text-[30px] font-light leading-none">{d.fmt(v)}</span>
                  <span className="text-sm text-ink-3">{d.unit}</span>
                </div>
                <div className={`mt-2 flex items-center gap-1.5 text-xs ${off ? 'text-[#8A5413]' : 'text-ink-3'}`}>
                  {off && <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal" aria-hidden />}
                  <span className="num">
                    基準 {d.fmt(base)} から {diff >= 0 ? '+' : ''}
                    {Math.round(diff * 100)}%{off ? '（基準外）' : ''}
                  </span>
                </div>
                <Sparkline values={series} className="mt-3 h-8 w-full" label={`${d.label}の直近7日`} />
              </div>
            )
          })}
        </div>
      </section>

      <ScanSection />

      <section className="panel p-5 lg:p-6 flex flex-col lg:flex-row lg:items-center gap-5 justify-between bg-gradient-to-r from-white to-teal-soft/60">
        <div>
          <div className="text-sm text-ink-3">バイタル × 体感から組んだ今日のケア</div>
          <p className="mt-1 text-lg font-medium leading-relaxed">{plan.headline}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {plan.reasons.map((r) => (
              <span key={r} className="rounded-md bg-white border border-line px-2 py-0.5 text-[13px] text-ink-2 num">{r}</span>
            ))}
          </div>
        </div>
        <button className="btn-teal shrink-0" onClick={() => dispatch({ type: 'nav', view: 'care' })} disabled={!plan.exercises.length}>
          {Math.round(plan.seconds / 60 * 10) / 10}分のケアを始める
        </button>
      </section>
    </div>
  )
}

function ScanSection() {
  const { state, dispatch } = useStore()
  const [side, setSide] = useState<'front' | 'back'>('front')
  const [sel, setSel] = useState<RegionId | null>(null)
  const [texture, setTexture] = useState<TextureId>('hard')
  const [intensity, setIntensity] = useState(3)
  const startRef = useRef<number | null>(null)
  const [lastSec, setLastSec] = useState<number | null>(null)

  const select = (r: RegionId) => {
    if (startRef.current === null) startRef.current = performance.now()
    setSel(r)
    const existing = state.scan.find((e) => e.region === r)
    if (existing) {
      setTexture(existing.texture)
      setIntensity(existing.intensity)
    }
  }
  const save = () => {
    if (!sel) return
    dispatch({ type: 'upsertScan', entry: { region: sel, texture, intensity } })
    if (startRef.current !== null) setLastSec((performance.now() - startRef.current) / 1000)
    startRef.current = null
    setSel(null)
  }
  const existing = sel ? state.scan.find((e) => e.region === sel) : undefined

  return (
    <section aria-labelledby="scan-h" className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 lg:px-6 py-4">
        <div>
          <h2 id="scan-h" className="h-section">体性感覚スキャン</h2>
          <p className="caption">違和感のある場所を押して、質感と強さを選びます</p>
        </div>
        <div className="seg" role="group" aria-label="表示する面">
          <button aria-pressed={side === 'front'} onClick={() => setSide('front')}>前面</button>
          <button aria-pressed={side === 'back'} onClick={() => setSide('back')}>背面</button>
        </div>
      </div>

      <div className="grid md:grid-cols-[minmax(220px,300px)_1fr]">
        <div className="relative flex justify-center bg-[#F7F9F8] px-4 py-6 md:border-r border-line">
          <BodyMap side={side} entries={state.scan} selected={sel} onSelect={select} className="h-[400px] w-auto" />
          <div className="absolute bottom-3 left-4 flex items-center gap-2 text-[11px] text-ink-3" aria-hidden>
            強度
            {HEAT_RAMP.map((c, i) => (
              <span key={c} className="flex items-center gap-0.5"><span className="h-2 w-2 rounded-full" style={{ background: c }} />{i + 1}</span>
            ))}
          </div>
        </div>

        <div className="p-5 lg:p-6 flex flex-col">
          {sel ? (
            <div className="sheet-in space-y-5" key={sel}>
              <div className="flex items-baseline justify-between">
                <h3 className="text-xl font-bold">{REGIONS[sel].name}</h3>
                <button className="text-sm text-ink-3 hover:text-ink" onClick={() => setSel(null)}>閉じる</button>
              </div>
              <fieldset>
                <legend className="text-sm text-ink-2 mb-2">どんな感じ？</legend>
                <div className="flex flex-wrap gap-2">
                  {TEXTURE_ORDER.map((t) => (
                    <button
                      key={t}
                      aria-pressed={texture === t}
                      onClick={() => setTexture(t)}
                      className={`chip ${texture === t ? 'bg-ink text-white border-ink' : 'bg-white border-line text-ink hover:border-ink-3'}`}
                    >
                      {TEXTURES[t].label}
                    </button>
                  ))}
                </div>
                <p className="caption mt-2">{TEXTURES[texture].hint}</p>
              </fieldset>
              <fieldset>
                <legend className="text-sm text-ink-2 mb-2">どのくらい気になる？</legend>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      aria-pressed={intensity === n}
                      aria-label={`強度${n}`}
                      onClick={() => setIntensity(n)}
                      className={`num h-11 w-11 rounded-full border text-[15px] transition-colors ${
                        intensity === n ? 'text-white border-transparent' : 'border-line bg-white hover:border-ink-3'
                      }`}
                      style={intensity === n ? { background: HEAT_RAMP[n - 1] } : undefined}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="mt-1.5 flex justify-between w-[252px] text-[11px] text-ink-3"><span>かすか</span><span>強く気になる</span></div>
              </fieldset>
              <div className="flex gap-2 pt-1">
                <button className="btn-primary" onClick={save}>{existing ? '更新する' : '記録する'}</button>
                {existing && (
                  <button className="btn-ghost" onClick={() => { dispatch({ type: 'removeScan', region: sel }); setSel(null) }}>
                    この部位を外す
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="font-medium">今日の記録</h3>
                {lastSec !== null && <span className="num text-xs text-ink-3">直近の記録 {lastSec.toFixed(1)}秒</span>}
              </div>
              {state.scan.length === 0 ? (
                <p className="text-ink-2 leading-relaxed">気になる場所はありません。人体図の点を押すと記録を始められます。</p>
              ) : (
                <ul className="divide-y divide-line border-y border-line">
                  {state.scan.map((e) => (
                    <li key={e.region}>
                      <button className="w-full flex items-center gap-3 py-3 text-left hover:bg-paper/60 px-1" onClick={() => { setSide(sideFor(e.region)); select(e.region) }}>
                        <span className="num h-7 w-7 shrink-0 rounded-full text-white text-sm flex items-center justify-center" style={{ background: HEAT_RAMP[e.intensity - 1] }}>{e.intensity}</span>
                        <span className="font-medium">{REGIONS[e.region].name}</span>
                        <span className="text-ink-2 text-sm">{TEXTURES[e.texture].label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {state.scan.length > 0 && (
                  <button className="text-sm text-ink-3 hover:text-ink underline underline-offset-4" onClick={() => dispatch({ type: 'clearScan' })}>
                    すべて消す
                  </button>
                )}
              </div>
              <p className="caption pt-2">記録は体感の主観的なメモです。痛みが強い、しびれが広がるなどの場合は医療機関に相談してください。</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

const sideFor = (r: RegionId): 'front' | 'back' =>
  ['upper_back', 'lower_back', 'calf_l', 'calf_r'].includes(r) ? 'back' : 'front'
