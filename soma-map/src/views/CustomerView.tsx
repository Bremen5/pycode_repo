import { useMemo, useState } from 'react'
import { BodyMap, DepthLegend, regionVisible, type View } from '../components/BodyMap'
import { Badge, Card, Dot, Meter, Segmented, dateLabel, timeAgo } from '../components/ui'
import {
  type Depth, type Mark, type RegionId, type Side, type TextureId,
  APPROACHES, CLIENT, CONTEXT_TAGS, DEPTH_LABEL, REGIONS, SIDE_LABEL, TEXTURES, markLabel, uid,
} from '../data'
import type { Store } from '../store'

export function CustomerView({ store, go }: { store: Store; go: (v: 'practitioner' | 'kpi') => void }) {
  const { state, setDraft, submitMap } = store
  const { draft } = state
  const [view, setView] = useState<View>('back')
  const [sel, setSel] = useState<{ region: RegionId; side: Side } | null>({ region: 'scapula', side: 'R' })
  const [justSent, setJustSent] = useState(false)

  const current = sel ? draft.marks.find((m) => m.region === sel.region && (m.side === sel.side || m.side === 'C')) : undefined

  const upsert = (patch: Partial<Mark>) => {
    if (!sel) return
    const base: Mark = current ?? { id: uid(), region: sel.region, side: sel.side, textures: [], intensity: 3, depth: 'middle' }
    const next = { ...base, ...patch }
    const marks = current ? draft.marks.map((m) => (m.id === current.id ? next : m)) : [...draft.marks, next]
    setDraft({ ...draft, marks: marks.filter((m) => m.textures.length > 0) })
    setJustSent(false)
  }
  const toggleTexture = (t: TextureId) => {
    const ts = current?.textures ?? []
    upsert({ textures: ts.includes(t) ? ts.filter((x) => x !== t) : [...ts, t].slice(-2) })
  }
  const remove = (id: string) => setDraft({ ...draft, marks: draft.marks.filter((m) => m.id !== id) })

  const pending = state.maps.filter((m) => m.status === 'submitted')
  const lastTreated = [...state.maps].reverse().find((m) => m.status === 'treated')
  const lastFb = lastTreated && state.feedback.find((f) => f.mapId === lastTreated.id)
  const history = useMemo(() => state.feedback.map((f) => ({ f, map: state.maps.find((m) => m.id === f.mapId)! })).filter((x) => x.map), [state.feedback, state.maps])

  const send = () => { submitMap(); setJustSent(true) }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Profile */}
      <div className="space-y-5 lg:col-span-3">
        <Card kicker="Client" title={<>{CLIENT.name}<span className="ml-2 text-xs font-normal text-slate-500">{CLIENT.age}歳</span></>}>
          <p className="text-xs text-slate-500">{CLIENT.job}・来店 {CLIENT.visits + history.length - 2} 回目</p>
          <div className="mt-4 rounded-xl bg-slate-50 p-3">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">ウェアラブルが捉える「外側」</div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              {[['HRV', `${CLIENT.wearable.hrv} ms`], ['安静時心拍', `${CLIENT.wearable.restingHr} bpm`], ['歩数', CLIENT.wearable.steps.toLocaleString()], ['睡眠スコア', CLIENT.wearable.sleepScore]].map(([k, v]) => (
                <div key={k}><dt className="text-slate-400">{k}</dt><dd className="font-mono font-semibold text-slate-700">{v}</dd></div>
              ))}
            </dl>
          </div>
          <div className="mt-3 rounded-xl border border-dashed border-teal-300 bg-teal-50/50 p-3 text-xs leading-relaxed text-teal-900">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-teal-700">SOMA-MAP が捉える「内側」</div>
            「右の肩甲骨の内側が鉄板」「左のお尻の奥が詰まる」— 数値にならない体性感覚を、構造化データに。
          </div>
        </Card>

        <Card kicker="Context" title="今日のコンディション">
          <div className="flex flex-wrap gap-1.5">
            {CONTEXT_TAGS.map((t) => {
              const on = draft.context.includes(t)
              return (
                <button key={t} onClick={() => setDraft({ ...draft, context: on ? draft.context.filter((x) => x !== t) : [...draft.context, t] })}
                  className={`rounded-full px-2.5 py-1 text-xs transition ${on ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {t}
                </button>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Body map */}
      <Card className="lg:col-span-5" kicker="Step 1" title="違和感のある場所をタップ" right={<Segmented size="sm" value={view} onChange={setView} options={[{ value: 'front', label: '前面' }, { value: 'back', label: '背面' }]} />}>
        <div className="relative rounded-xl bg-gradient-to-b from-slate-50 to-white py-4">
          <BodyMap view={view} marks={draft.marks} selected={sel} onSelect={(region, side) => setSel({ region, side })} />
          {draft.marks.some((m) => !regionVisible(view, m.region)) && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-[11px] text-slate-500 shadow-sm ring-1 ring-slate-200">
              {view === 'front' ? '背面' : '前面'}にも入力があります
            </div>
          )}
        </div>
        <div className="mt-3"><DepthLegend /></div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Object.entries(TEXTURES).map(([k, t]) => (
            <span key={k} className="flex items-center gap-1 text-[11px] text-slate-500"><Dot color={t.color} />{t.label}</span>
          ))}
        </div>
      </Card>

      {/* Editor */}
      <div className="space-y-5 lg:col-span-4">
        <Card kicker="Step 2" title={sel ? <>{SIDE_LABEL[current?.side ?? sel.side]}{REGIONS[sel.region].label}<span className="ml-2 text-xs font-normal text-slate-400">どんな感じ？</span></> : '部位を選択してください'}>
          {sel && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">左右</span>
                <Segmented size="sm" value={current?.side ?? sel.side} onChange={(s) => { setSel({ ...sel, side: s }); if (current) upsert({ side: s }) }}
                  options={[{ value: 'R', label: '右' }, { value: 'L', label: '左' }, { value: 'C', label: '両側/中央' }]} />
              </div>
              <div>
                <div className="mb-2 text-xs text-slate-500">質感（最大 2 つ）</div>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(TEXTURES) as TextureId[]).map((t) => {
                    const on = current?.textures.includes(t)
                    const tx = TEXTURES[t]
                    return (
                      <button key={t} onClick={() => toggleTexture(t)}
                        className={`rounded-xl border p-2.5 text-left transition ${on ? 'border-transparent ring-2' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
                        style={on ? { background: `${tx.color}14`, boxShadow: `0 0 0 2px ${tx.color}` } : undefined}>
                        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-800"><Dot color={tx.color} />{tx.label}</div>
                        <div className="mt-0.5 text-[10.5px] leading-snug text-slate-500">{tx.hint}</div>
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className={current ? '' : 'pointer-events-none opacity-40'}>
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500"><span>強さ</span><span className="font-mono text-slate-800">{current?.intensity ?? 3} / 5</span></div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} onClick={() => upsert({ intensity: n })}
                      className={`h-9 rounded-lg text-sm font-semibold transition ${(current?.intensity ?? 0) >= n ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>{n}</button>
                  ))}
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-slate-400"><span>気になる程度</span><span>常に意識が向く</span></div>
                <div className="mb-2 mt-4 text-xs text-slate-500">深さ</div>
                <Segmented value={current?.depth ?? 'middle'} onChange={(dd: Depth) => upsert({ depth: dd })}
                  options={(['surface', 'middle', 'deep'] as Depth[]).map((dd) => ({ value: dd, label: DEPTH_LABEL[dd] }))} />
              </div>
              {!current && <p className="text-[11px] text-slate-400">質感を選ぶとマップに追加されます</p>}
            </div>
          )}
        </Card>

        <Card kicker="Step 3" title="感覚マップを送信" right={<Badge tone="teal">{draft.marks.length} 部位</Badge>}>
          <ul className="space-y-1.5">
            {draft.marks.map((m) => (
              <li key={m.id} className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50">
                <Dot color={TEXTURES[m.textures[0]].color} />
                <button className="font-medium text-slate-800 hover:underline" onClick={() => { setSel({ region: m.region, side: m.side }); setView(regionVisible('back', m.region) ? 'back' : 'front') }}>{markLabel(m)}</button>
                <span className="truncate text-slate-500">{m.textures.map((t) => TEXTURES[t].label).join('・')}</span>
                <span className="ml-auto font-mono text-slate-500">{m.intensity}</span>
                <button onClick={() => remove(m.id)} className="text-slate-300 opacity-0 transition group-hover:opacity-100 hover:text-rose-500" aria-label="削除">✕</button>
              </li>
            ))}
          </ul>
          <textarea value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} rows={3}
            className="mt-3 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 outline-none focus:border-teal-400 focus:bg-white"
            placeholder="ことばにすると…（任意）" />
          <button onClick={send} disabled={!draft.marks.length}
            className="mt-3 w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 disabled:opacity-40">
            感覚マップを送信 →
          </button>
          {(justSent || pending.length > 0) && (
            <div className="rise mt-3 flex items-center justify-between gap-2 rounded-xl bg-teal-50 p-3 text-xs text-teal-900">
              <span>✓ 送信済み {pending.length > 0 && `（${timeAgo(pending[pending.length - 1].createdAt)}）`}— 施術者用ブリーフィングを自動生成しました</span>
              <button onClick={() => go('practitioner')} className="shrink-0 font-semibold text-teal-700 underline-offset-2 hover:underline">施術者ビューへ</button>
            </div>
          )}
        </Card>
      </div>

      {/* Before / After */}
      <Card className="lg:col-span-8" kicker="Before / After" title={lastTreated ? `前回セッション（${dateLabel(lastTreated.createdAt)}）の変化` : 'ビフォーアフター'}
        right={lastFb && <div className="text-right"><div className="font-mono text-2xl font-semibold text-teal-700">−{lastFb.reductionPct}%</div><div className="text-[10px] text-slate-400">違和感の総量</div></div>}>
        {lastTreated && lastFb ? (
          <div key={lastFb.id} className="rise grid gap-5 sm:grid-cols-[1fr_auto]">
            <ul className="space-y-3">
              {lastTreated.marks.map((m) => {
                const post = lastFb.post[m.id] ?? m.intensity
                return (
                  <li key={m.id}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-700"><Dot color={TEXTURES[m.textures[0]].color} />{markLabel(m)}<span className="font-normal text-slate-400">{m.textures.map((t) => TEXTURES[t].label).join('・')}</span></span>
                      <span className="font-mono text-slate-500">{m.intensity} → <b className="text-teal-700">{post}</b></span>
                    </div>
                    <Meter value={post} ghost={m.intensity} />
                  </li>
                )
              })}
              <li className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-slate-500">
                適用アプローチ：{lastFb.approaches.map((a) => <Badge key={a} tone="indigo">{APPROACHES[a].short}</Badge>)}
              </li>
            </ul>
            <div className="flex gap-2 rounded-xl bg-slate-50 p-2">
              <div className="text-center"><div className="text-[10px] text-slate-400">Before</div><BodyMap view="back" marks={lastTreated.marks} readOnly compact /></div>
              <div className="text-center"><div className="text-[10px] font-semibold text-teal-700">After</div>
                <BodyMap view="back" marks={lastTreated.marks.map((m) => ({ ...m, intensity: lastFb.post[m.id] ?? m.intensity })).filter((m) => m.intensity > 0)} readOnly compact />
              </div>
            </div>
          </div>
        ) : <p className="text-sm text-slate-400">施術後フィードバックが届くと、ここに変化が表示されます。</p>}
      </Card>

      <Card className="lg:col-span-4" kicker="Journey" title="セッション履歴">
        <ol className="relative space-y-3 border-l border-slate-200 pl-4">
          {history.map(({ f, map }, i) => (
            <li key={f.id} className={`relative ${i === history.length - 1 ? 'rise' : ''}`}>
              <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-teal-600 ring-1 ring-teal-600" />
              <div className="flex items-baseline justify-between text-xs"><span className="font-medium text-slate-700">{dateLabel(f.createdAt)}・{map.marks.length}部位</span><span className="font-mono font-semibold text-teal-700">−{f.reductionPct}%</span></div>
              <div className="mt-1"><Meter value={f.reductionPct} max={100} /></div>
            </li>
          ))}
          {pending.map((p) => (
            <li key={p.id} className="relative text-xs text-slate-500">
              <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-400 ring-1 ring-amber-400" />
              {dateLabel(p.createdAt)}・施術待ち（{p.marks.length}部位）
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
