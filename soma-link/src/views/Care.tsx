import { useEffect, useMemo, useRef, useState } from 'react'
import BodyMap, { HEAT_RAMP } from '../components/BodyMap'
import { AFTER_FEELS, APPROACHES, REGIONS, TEXTURES, VITAL_PROFILES } from '../data/catalog'
import { exerciseSeconds, type Exercise } from '../data/exercises'
import type { AfterEntry } from '../data/types'
import { buildPlan, mainApproach } from '../logic/prescribe'
import { useStore } from '../state/store'

type Stage = 'plan' | 'play' | 'after' | 'done'

export default function Care() {
  const { state, dispatch } = useStore()
  const vitals = VITAL_PROFILES[state.mode].vitals
  const plan = useMemo(() => buildPlan(state.mode, vitals, state.scan), [state.mode, vitals, state.scan])
  const [stage, setStage] = useState<Stage>('plan')
  const [lockedPlan, setLockedPlan] = useState(plan)
  const [lastResults, setLastResults] = useState<AfterEntry[]>([])

  if (stage === 'play')
    return <Player exercises={lockedPlan.exercises} onExit={() => setStage('plan')} onFinish={() => setStage('after')} />
  if (stage === 'after')
    return (
      <AfterForm
        onSave={(results) => {
          dispatch({
            type: 'completeSession',
            session: {
              id: `t${Date.now()}`,
              exerciseIds: lockedPlan.exercises.map((e) => e.id),
              approach: mainApproach(lockedPlan.exercises),
              results,
              at: new Date().toTimeString().slice(0, 5),
            },
          })
          setLastResults(results)
          setStage('done')
        }}
      />
    )
  if (stage === 'done') return <Done results={lastResults} onAgain={() => setStage('plan')} />

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm text-ink-3">{VITAL_PROFILES[state.mode].label}の日 × 今日のスキャン</p>
        <h1 className="mt-1 text-[28px] lg:text-[34px] font-bold leading-snug max-w-[24em]">{plan.headline}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink-3">組み立ての根拠</span>
          {plan.reasons.map((r) => (
            <span key={r} className="rounded-md bg-white border border-line px-2 py-0.5 text-[13px] text-ink-2 num">{r}</span>
          ))}
        </div>
      </header>

      {plan.exercises.length === 0 ? (
        <div className="panel p-8 text-center">
          <p className="text-lg">記録された違和感がありません。</p>
          <button className="btn-primary mt-4" onClick={() => dispatch({ type: 'nav', view: 'home' })}>スキャンに戻る</button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_300px] gap-6">
          <ol className="panel divide-y divide-line">
            {plan.exercises.map((ex, i) => (
              <li key={ex.id} className="p-5 lg:p-6 flex gap-4">
                <span className="num mt-0.5 h-8 w-8 shrink-0 rounded-full border border-line flex items-center justify-center text-sm text-ink-2">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <h2 className="text-lg font-bold">{ex.title}</h2>
                    <span className="num text-sm text-ink-3">{exerciseSeconds(ex)}秒</span>
                  </div>
                  <p className="text-sm text-ink-2 mt-0.5">{APPROACHES[ex.approach].label}。{ex.posture}</p>
                  <p className="mt-3 text-[15px] leading-relaxed">
                    <span className="text-ink-3 text-sm">感じられればOK：</span>
                    {ex.cues[0].cue}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <aside className="space-y-4">
            <div className="panel p-5">
              <div className="num text-[40px] font-light leading-none">
                {Math.floor(plan.seconds / 60)}:{String(plan.seconds % 60).padStart(2, '0')}
              </div>
              <p className="caption mt-1">伸ばしすぎず、感覚を確かめるペースで進みます。痛みが出たらその場で止めてください。</p>
              <button
                className="btn-teal w-full mt-5"
                onClick={() => {
                  setLockedPlan(plan)
                  setStage('play')
                }}
              >
                ガイドを始める
              </button>
            </div>
            <div className="panel p-5 flex gap-4 items-center">
              <BodyMap side="front" entries={state.scan} className="h-36 w-auto shrink-0" />
              <ul className="text-sm space-y-1.5">
                {state.scan.map((s) => (
                  <li key={s.region}>
                    <span className="font-medium">{REGIONS[s.region].short}</span>
                    <span className="text-ink-3"> {TEXTURES[s.texture].label} </span>
                    <span className="num">{s.intensity}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

/* ---------------- Player ---------------- */

function Player({ exercises, onExit, onFinish }: { exercises: Exercise[]; onExit: () => void; onFinish: () => void }) {
  const steps = useMemo(() => {
    let t = 0
    return exercises.flatMap((ex, ei) => ex.cues.map((c, ci) => {
      const s = { ex, ei, ci, cue: c, start: t }
      t += c.seconds
      return s
    }))
  }, [exercises])
  const total = steps.reduce((s, x) => s + x.cue.seconds, 0)

  const [elapsed, setElapsed] = useState(0)
  const [paused, setPaused] = useState(false)
  const [speed, setSpeed] = useState(1)
  const last = useRef<number | null>(null)

  useEffect(() => {
    let raf = 0
    const loop = (ts: number) => {
      if (last.current !== null && !paused) setElapsed((e) => Math.min(total, e + ((ts - last.current!) / 1000) * speed))
      last.current = ts
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      last.current = null
    }
  }, [paused, speed, total])

  useEffect(() => {
    if (elapsed >= total) onFinish()
  }, [elapsed, total, onFinish])

  const idx = Math.max(0, steps.findIndex((s) => elapsed < s.start + s.cue.seconds))
  const step = steps[idx] ?? steps[steps.length - 1]
  const { inhale, exhale } = step.ex.breath
  const cyc = elapsed % (inhale + exhale)
  const inhaling = cyc < inhale
  const p = inhaling ? cyc / inhale : 1 - (cyc - inhale) / exhale
  const eased = 0.5 - Math.cos(Math.PI * p) / 2
  const remain = Math.ceil(total - elapsed)

  return (
    <div className="fixed inset-0 lg:left-[248px] z-40 overflow-y-auto bg-teal-deep text-white flex flex-col">
      <div className="flex items-center justify-between px-5 lg:px-10 pt-5">
        <button className="text-sm text-white/70 hover:text-white" onClick={onExit}>終了する</button>
        <div className="text-sm text-white/70">
          {step.ex.title}
          <span className="num ml-2">{step.ei + 1}/{exercises.length}</span>
        </div>
        <div className="num text-sm text-white/70">残り {Math.floor(remain / 60)}:{String(remain % 60).padStart(2, '0')}</div>
      </div>

      <div className="flex gap-1 px-5 lg:px-10 mt-4" aria-hidden>
        {steps.map((s, i) => (
          <div key={i} className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden" style={{ flexGrow: s.cue.seconds }}>
            <div className="h-full bg-white/80" style={{ width: `${Math.min(100, Math.max(0, ((elapsed - s.start) / s.cue.seconds) * 100))}%` }} />
          </div>
        ))}
      </div>

      <div className="flex-1 grid lg:grid-cols-[1fr_minmax(280px,380px)] items-center gap-8 px-6 lg:px-16 py-10">
        <div key={idx} className="sheet-in max-w-[640px]">
          <div className="text-sm text-[#9FD3CB]">感じられればOK</div>
          <p className="mt-3 text-[30px] lg:text-[42px] font-bold leading-[1.35]">{step.cue.cue}</p>
          <p className="mt-6 text-lg text-white/75 leading-relaxed">{step.cue.sub}</p>
          <p className="mt-2 text-sm text-white/50">{step.ex.posture}</p>
        </div>

        <div className="flex flex-col items-center">
          <div className="relative h-64 w-64 flex items-center justify-center" aria-hidden>
            <div className="absolute inset-0 rounded-full border border-white/15" />
            <div className="absolute inset-8 rounded-full border border-white/10" />
            <div
              className="rounded-full bg-[#7DC0B6]/90"
              style={{ width: 256, height: 256, transform: `scale(${0.35 + eased * 0.6})`, boxShadow: '0 0 60px rgba(125,192,182,.35)' }}
            />
          </div>
          <div className="mt-5 text-xl" aria-live="polite">{inhaling ? '鼻から吸う' : '長く吐く'}</div>
          <div className="num text-sm text-white/60 mt-1">吸う {inhale}秒 ／ 吐く {exhale}秒</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 px-5 pb-10">
        <button className="btn bg-white text-teal-deep hover:bg-white/90 min-w-32" onClick={() => setPaused((x) => !x)}>
          {paused ? '再開' : '一時停止'}
        </button>
        <button
          className="btn border border-white/30 text-white hover:bg-white/10"
          onClick={() => setElapsed(steps[idx + 1]?.start ?? total)}
        >
          次の感覚へ
        </button>
        <button
          className={`btn border text-white ${speed > 1 ? 'border-[#9FD3CB] bg-white/10' : 'border-white/30 hover:bg-white/10'}`}
          aria-pressed={speed > 1}
          onClick={() => setSpeed((s) => (s > 1 ? 1 : 12))}
        >
          デモ早送り ×12
        </button>
      </div>
    </div>
  )
}

/* ---------------- Before / After ---------------- */

function AfterForm({ onSave }: { onSave: (r: AfterEntry[]) => void }) {
  const { state } = useStore()
  const [rows, setRows] = useState<AfterEntry[]>(() =>
    state.scan.map((s) => ({
      region: s.region,
      before: s.intensity,
      after: Math.max(0, s.intensity - 2),
      textureBefore: s.texture,
      feel: '通った感覚',
    })),
  )
  const set = (i: number, patch: Partial<AfterEntry>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)))

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <p className="text-sm text-ink-3">ケアおつかれさまでした</p>
        <h1 className="mt-1 text-[28px] lg:text-[34px] font-bold">今の感覚を、もう一度だけ記録する</h1>
        <p className="caption mt-2">変化がなくても大切なデータです。そのまま記録してください。</p>
      </header>
      <ul className="space-y-4">
        {rows.map((r, i) => (
          <li key={r.region} className="panel p-5 lg:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">{REGIONS[r.region].name}</h2>
              <span className="text-sm text-ink-3">ケア前：{TEXTURES[r.textureBefore].label}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-3">
                <span className="num h-11 w-11 rounded-full text-white flex items-center justify-center text-[15px]" style={{ background: HEAT_RAMP[r.before - 1] }}>{r.before}</span>
                <svg width="28" height="10" viewBox="0 0 28 10" aria-hidden><path d="M0 5h24m-4-4 4 4-4 4" stroke="#6F7D8C" fill="none" strokeWidth="1.5" /></svg>
              </div>
              <div className="flex gap-2" role="group" aria-label="ケア後の強度">
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    aria-pressed={r.after === n}
                    aria-label={n === 0 ? '気にならない' : `強度${n}`}
                    onClick={() => set(i, { after: n })}
                    className={`num h-11 w-11 rounded-full border text-[15px] transition-colors ${r.after === n ? 'text-white border-transparent' : 'border-line bg-white hover:border-ink-3'}`}
                    style={r.after === n ? { background: n === 0 ? '#7E9B7C' : HEAT_RAMP[n - 1] } : undefined}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="感覚の変化">
              {AFTER_FEELS.map((f) => (
                <button
                  key={f}
                  aria-pressed={r.feel === f}
                  onClick={() => set(i, { feel: f })}
                  className={`chip ${r.feel === f ? 'bg-ink text-white border-ink' : 'bg-white border-line hover:border-ink-3'}`}
                >
                  {f}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <button className="btn-primary" onClick={() => onSave(rows)}>記録してレポートに反映</button>
    </div>
  )
}

function Done({ results, onAgain }: { results: AfterEntry[]; onAgain: () => void }) {
  const { dispatch } = useStore()
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-[28px] lg:text-[34px] font-bold">記録しました</h1>
      <div className="panel divide-y divide-line">
        {results.map((r) => (
          <div key={r.region} className="flex flex-wrap items-center gap-4 p-5">
            <span className="font-medium w-36">{REGIONS[r.region].name}</span>
            <span className="num text-2xl font-light">
              {r.before} <span className="text-ink-3 text-base">→</span> {r.after}
            </span>
            <span className="text-sm text-ink-2">{TEXTURES[r.textureBefore].label}から「{r.feel}」へ</span>
          </div>
        ))}
      </div>
      <p className="text-ink-2 leading-relaxed">
        この変化は診察室レポートの「ケア後の反応」と、事業インサイトの蓄積レコードに追加されました。
      </p>
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" onClick={() => dispatch({ type: 'nav', view: 'report' })}>診察室レポートを見る</button>
        <button className="btn-ghost" onClick={onAgain}>今の状態でもう一度組む</button>
      </div>
    </div>
  )
}
