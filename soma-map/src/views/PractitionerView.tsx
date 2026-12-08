import { useMemo, useState } from 'react'
import { BodyMap } from '../components/BodyMap'
import { Badge, Card, Dot, Meter, dateLabel, timeAgo } from '../components/ui'
import {
  type ApproachId, type PatternStat, type SensationMap,
  APPROACHES, CLIENT, DEPTH_LABEL, STORE, TEXTURES, markLabel, translate,
} from '../data'
import type { Store } from '../store'

export function PractitionerView({ store, go }: { store: Store; go: (v: 'customer' | 'kpi') => void }) {
  const { state } = store
  const pending = [...state.maps].reverse().find((m) => m.status === 'submitted')
  const map = pending ?? state.maps[state.maps.length - 1]
  if (!map) return null
  return <Briefing key={map.id} map={map} isPending={!!pending} patterns={state.patterns} store={store} go={go} />
}

function Briefing({ map, isPending, patterns, store, go }: { map: SensationMap; isPending: boolean; patterns: PatternStat[]; store: Store; go: (v: 'customer' | 'kpi') => void }) {
  // Freeze the briefing to the patterns at the time the map arrived, so it doesn't reshuffle after feedback.
  const [b] = useState(() => translate(map, patterns))
  const existing = store.state.feedback.find((f) => f.mapId === map.id)
  const [approaches, setApproaches] = useState<ApproachId[]>(existing?.approaches ?? b.recommended.slice(0, 2).map((r) => r.approach))
  const [post, setPost] = useState<Record<string, number>>(existing?.post ?? Object.fromEntries(map.marks.map((m) => [m.id, Math.max(0, m.intensity - 2)])))
  const [note, setNote] = useState(existing?.note ?? '右菱形筋の中間層に面での硬さ。左梨状筋深層に TP、90 秒持続圧で詰まり感が抜けたと本人談。')
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [sent, setSent] = useState(!!existing)

  const pre = map.marks.reduce((a, m) => a + m.intensity, 0)
  const after = map.marks.reduce((a, m) => a + (post[m.id] ?? m.intensity), 0)
  const reduction = Math.round((1 - after / pre) * 100)

  const submit = () => { store.submitFeedback(map.id, approaches, post, note); setSent(true) }
  const locked = sent || !isPending

  const sameDay = useMemo(() => new Date(map.createdAt).toDateString() === new Date().toDateString(), [map.createdAt])

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Banner */}
      <div className="lg:col-span-12">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl bg-slate-900 px-5 py-4 text-white">
          <div>
            <div className="text-[10px] uppercase tracking-[0.14em] text-teal-300">{STORE.name}</div>
            <div className="mt-0.5 text-sm text-slate-300">担当：{STORE.practitioner}</div>
          </div>
          <div className="h-8 w-px bg-slate-700" />
          <div>
            <div className="text-base font-semibold">{CLIENT.name} 様 <span className="text-xs font-normal text-slate-400">{CLIENT.age}歳・{CLIENT.job}</span></div>
            <div className="text-xs text-slate-400">感覚マップ受信 {sameDay ? timeAgo(map.createdAt) : dateLabel(map.createdAt)}・{map.marks.length}部位</div>
          </div>
          <div className="ml-auto">
            {isPending && !sent ? <Badge tone="amber">● 施術前ブリーフィング</Badge> : <Badge tone="teal">✓ フィードバック送信済み</Badge>}
          </div>
        </div>
      </div>

      {/* Left: raw input */}
      <div className="space-y-5 lg:col-span-4">
        <Card kicker="Client input" title="顧客が描いた感覚マップ">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-50 py-2">
            <div className="text-center text-[10px] text-slate-400">前面<BodyMap view="front" marks={map.marks} readOnly compact /></div>
            <div className="text-center text-[10px] text-slate-400">背面<BodyMap view="back" marks={map.marks} readOnly compact /></div>
          </div>
          <ul className="mt-3 space-y-2">
            {b.priority.map((m, i) => (
              <li key={m.id} className="flex items-center gap-2 text-xs">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] text-white">{i + 1}</span>
                <span className="font-medium text-slate-800">{markLabel(m)}</span>
                <span className="flex flex-wrap gap-1">{m.textures.map((t) => <span key={t} className="flex items-center gap-1 text-slate-500"><Dot color={TEXTURES[t].color} size={6} />{TEXTURES[t].label}</span>)}</span>
                <span className="ml-auto whitespace-nowrap font-mono text-slate-500">{DEPTH_LABEL[m.depth]}・{m.intensity}</span>
              </li>
            ))}
          </ul>
          {map.note && <blockquote className="mt-4 border-l-2 border-teal-500 pl-3 text-xs italic leading-relaxed text-slate-600">「{map.note}」</blockquote>}
          {map.context.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{map.context.map((c) => <Badge key={c}>{c}</Badge>)}</div>}
        </Card>
      </div>

      {/* Right: briefing */}
      <div className="space-y-5 lg:col-span-8">
        <Card kicker="Somatic Translation Engine" title="施術ブリーフィング（自動生成）" right={<Badge tone="indigo">⚡ 0.8 秒で翻訳</Badge>}>
          <p className="rounded-xl bg-gradient-to-r from-teal-50 to-indigo-50 p-3.5 text-[13px] font-medium leading-relaxed text-slate-800">{b.headline}</p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <h4 className="mb-2 text-xs font-semibold text-slate-500">◎ 狙うべき層</h4>
              <div className="space-y-1.5">
                {b.layers.map((l) => (
                  <div key={l.depth} className="flex items-start gap-2 text-xs">
                    <span className={`w-14 shrink-0 rounded-md py-0.5 text-center font-semibold ${l.depth === 'deep' ? 'bg-slate-900 text-white' : l.depth === 'middle' ? 'bg-slate-500 text-white' : 'bg-slate-200 text-slate-700'}`}>{DEPTH_LABEL[l.depth]}</span>
                    <span className="text-slate-700">{l.regions.join('、')}</span>
                  </div>
                ))}
              </div>
              {b.asymmetry && <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50/60 p-2.5 text-[11.5px] leading-relaxed text-indigo-900"><b>連鎖仮説：</b>{b.asymmetry}</div>}
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold text-slate-500">↘ 圧の方向性</h4>
              <ul className="space-y-2">
                {b.pressure.map((p) => (
                  <li key={p.region} className="flex gap-2 text-[11.5px] leading-relaxed"><span className="mt-1.5"><Dot color={p.color} size={6} /></span><span><b className="text-slate-800">{p.region}</b><span className="text-slate-600">：{p.text}</span></span></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold text-slate-500">⟲ 確認すべき可動域 <span className="font-normal text-slate-400">{checked.size}/{b.rom.length}</span></h4>
              <ul className="space-y-1">
                {b.rom.map((r) => (
                  <li key={r}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-0.5 text-xs text-slate-700 hover:bg-slate-50">
                      <input type="checkbox" className="accent-teal-600" checked={checked.has(r)} onChange={() => setChecked((s) => { const n = new Set(s); n.has(r) ? n.delete(r) : n.add(r); return n })} />
                      <span className={checked.has(r) ? 'text-slate-400 line-through' : ''}>{r}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold text-slate-500">⚠ 禁忌・注意点</h4>
              <ul className="space-y-1.5">
                {b.cautions.map((c) => (
                  <li key={c.text} className={`rounded-lg px-2.5 py-1.5 text-[11.5px] leading-relaxed ${c.level === 'stop' ? 'bg-rose-50 text-rose-900' : c.level === 'warn' ? 'bg-amber-50 text-amber-900' : 'bg-slate-50 text-slate-700'}`}>
                    <b>{c.level === 'stop' ? '禁忌 ' : c.level === 'warn' ? '注意 ' : '参考 '}</b>{c.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        <Card kicker="Data-driven recommendation" title="類似パターンの実績から推奨されるアプローチ">
          <div className="grid gap-3 sm:grid-cols-3">
            {b.recommended.map((r, i) => (
              <div key={r.approach} className={`rounded-xl border p-3 ${i === 0 ? 'border-teal-300 bg-teal-50/40' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between"><span className="text-[10px] font-semibold text-slate-400">#{i + 1}</span><span className="font-mono text-sm font-semibold text-teal-700">−{r.expected}%</span></div>
                <div className="mt-1 text-[13px] font-semibold text-slate-800">{APPROACHES[r.approach].short}</div>
                <div className="mt-1 text-[10.5px] leading-snug text-slate-500">{r.reason}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10.5px] text-slate-400">期待軽減率＝同一「部位×質感」パターンで当該アプローチを適用した全店舗の施術後スコア平均</p>
        </Card>

        {/* Record */}
        <Card kicker="Session record" title="施術記録 & 施術後フィードバック" right={<div className="text-right"><div className={`font-mono text-3xl font-semibold transition-colors ${reduction >= 50 ? 'text-teal-700' : 'text-slate-700'}`}>+{Math.max(0, reduction)}%</div><div className="text-[10px] text-slate-400">体感改善（違和感軽減率）</div></div>}>
          <fieldset disabled={locked} className="space-y-5 disabled:opacity-80">
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-500">適用したアプローチ</div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(APPROACHES) as ApproachId[]).map((a) => {
                  const on = approaches.includes(a)
                  return (
                    <button key={a} onClick={() => setApproaches((s) => (on ? s.filter((x) => x !== a) : [...s, a]))}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${on ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                      {on ? '✓ ' : ''}{APPROACHES[a].short}
                    </button>
                  )
                })}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-500">施術後の体感（顧客に再確認して入力）</div>
              <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {map.marks.map((m) => {
                  const v = post[m.id] ?? m.intensity
                  return (
                    <div key={m.id}>
                      <div className="mb-1 flex justify-between text-xs"><span className="text-slate-700">{markLabel(m)}<span className="ml-1 text-slate-400">{TEXTURES[m.textures[0]].label}</span></span><span className="font-mono text-slate-500">{m.intensity} → <b className="text-teal-700">{v}</b></span></div>
                      <input type="range" min={0} max={m.intensity} value={v} onChange={(e) => setPost((p) => ({ ...p, [m.id]: Number(e.target.value) }))} className="w-full" />
                      <Meter value={v} ghost={m.intensity} />
                    </div>
                  )
                })}
              </div>
            </div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 outline-none focus:border-teal-400 focus:bg-white" placeholder="施術メモ（所見・次回への申し送り）" />
          </fieldset>

          {!locked ? (
            <button onClick={submit} disabled={!approaches.length}
              className="mt-4 w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-700 disabled:opacity-40">
              施術後フィードバックを送信（学習データに追加）
            </button>
          ) : (
            <div className="rise mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-teal-50 p-3 text-xs text-teal-900">
              <span>{sent && isPending ? '✓ 送信完了 — 顧客アプリのビフォーアフターと、全体の学習データに反映されました' : '新しい感覚マップはまだ届いていません（直近のセッションを表示中）'}</span>
              <span className="flex gap-3 font-semibold text-teal-700">
                <button onClick={() => go('customer')} className="hover:underline">顧客ビュー</button>
                <button onClick={() => go('kpi')} className="hover:underline">KPI ビュー →</button>
              </span>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
