import { useState } from 'react'
import { Badge, Card, fmt, timeAgo, yen } from '../components/ui'
import { APPROACHES, BASE_KPI, REGIONS, SAMPLE_HISTORY, STORE_HISTORY, TEXTURES, type RegionId, type TextureId } from '../data'
import type { Store } from '../store'

const TEAL = '#0d9488'

export function KpiView({ store }: { store: Store }) {
  const { state } = store
  const lu = state.lastUpdate
  const flashKey = lu?.at ?? 'init'

  const totalMaps = BASE_KPI.totalMaps + state.delta.maps
  const samples = BASE_KPI.learningSamples + state.delta.samples
  const stores = BASE_KPI.stores + state.delta.stores
  const arr = stores * BASE_KPI.arpaMonthly * 12
  const totalN = state.patterns.reduce((a, p) => a + p.n, 0)
  const weightedAvg = state.patterns.reduce((a, p) => a + p.avgReduction * p.n, 0) / totalN
  const coverage = state.patterns.length

  const tiles = [
    { k: '体性感覚マップ 総数', v: fmt(totalMaps), sub: `今月 +${fmt(3_412 + state.delta.maps)}`, hot: state.delta.maps > 0 },
    { k: '学習サンプル（感覚×施術×変化）', v: fmt(samples), sub: lu ? `直近 +${lu.samples} サンプル` : '前月比 +8.0%', hot: !!lu },
    { k: '導入店舗 / ARR', v: `${stores} 店舗`, sub: `ARR ${yen(arr)}（¥${fmt(BASE_KPI.arpaMonthly)}/店・月）` },
    { k: '主要パターン平均改善率', v: `${weightedAvg.toFixed(1)}%`, sub: lu ? `最新セッション −${lu.reduction}%` : '施術後の違和感軽減率', hot: !!lu },
  ]

  const patterns = [...state.patterns].sort((a, b) => b.n - a.n).slice(0, 10)

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.k + (t.hot ? flashKey : '')} className={`rounded-2xl border border-slate-200 bg-white p-4 ${t.hot ? 'flash' : ''}`}>
            <div className="text-[11px] font-medium text-slate-500">{t.k}</div>
            <div className="mt-1 font-mono text-[28px] font-semibold tracking-tight text-slate-900">{t.v}</div>
            <div className={`mt-0.5 text-[11px] ${t.hot ? 'font-semibold text-teal-700' : 'text-slate-400'}`}>{t.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7" kicker="Data moat" title="独自の体性感覚データ：学習サンプル累計" right={<Badge tone="teal">● Live</Badge>}>
          <AreaChart data={[...SAMPLE_HISTORY, { m: '12月', v: samples }]} flashKey={flashKey} />
          <p className="mt-2 text-[11px] text-slate-500">1 サンプル＝「部位 × 質感 × 強度/深さ」に「適用アプローチ」と「施術後スコア」が紐づいた、他社が持たない教師データ。</p>
        </Card>

        <Card className="lg:col-span-5" kicker="Unit economics" title="導入店舗のインパクト">
          <Compare label="リピート率（3ヶ月）" before={BASE_KPI.repeatBefore} after={BASE_KPI.repeatAfter} unit="%" max={100} />
          <Compare label="初回ヒアリング時間" before={BASE_KPI.firstVisitHearingMin.before} after={BASE_KPI.firstVisitHearingMin.after} unit="分" max={16} invert />
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[['施術者', fmt(BASE_KPI.practitioners) + '名'], ['NRR', '124%'], ['月次解約率', '0.9%']].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 py-2.5"><div className="font-mono text-base font-semibold text-slate-800">{v}</div><div className="text-[10px] text-slate-500">{k}</div></div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7" kicker="Pattern intelligence" title="感覚パターン別 改善率（施術後の違和感軽減）"
          right={<span className="text-[11px] text-slate-400">網羅 {coverage}/54 パターン</span>}>
          <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_auto] items-center gap-x-3 gap-y-2.5 text-xs">
            <div className="text-[10px] font-semibold text-slate-400">部位 × 質感</div>
            <div className="text-[10px] font-semibold text-slate-400">平均改善率 ／ 最適アプローチ</div>
            <div className="text-right text-[10px] font-semibold text-slate-400">n</div>
            {patterns.map((p) => {
              const [r, t] = p.key.split(':') as [RegionId, TextureId]
              const hot = lu?.keys.includes(p.key)
              return (
                <Row key={p.key + (hot ? flashKey : '')} hot={hot}>
                  <div className="truncate"><span className="font-medium text-slate-800">{REGIONS[r].short}</span><span className="text-slate-400"> × </span><span className="text-slate-600">{TEXTURES[t].label}</span></div>
                  <div title={`平均 ${p.avgReduction}% / ${APPROACHES[p.best].short} 適用時 ${p.bestReduction}%`}>
                    <div className="relative h-4">
                      <div className="absolute inset-y-[5px] left-0 right-0 rounded-full bg-slate-100" />
                      <div className="absolute inset-y-[5px] left-0 rounded-full transition-all duration-1000" style={{ width: `${p.avgReduction}%`, background: TEAL }} />
                      <div className="absolute top-0 h-4 w-0.5 rounded bg-indigo-600" style={{ left: `${p.bestReduction}%` }} />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500"><span className="font-mono">{p.avgReduction.toFixed(1)}%</span><span>{APPROACHES[p.best].short} → <b className="font-mono text-indigo-700">{p.bestReduction.toFixed(1)}%</b></span></div>
                  </div>
                  <div className={`text-right font-mono ${hot ? 'font-semibold text-teal-700' : 'text-slate-500'}`}>{fmt(p.n)}</div>
                </Row>
              )
            })}
          </div>
          <div className="mt-3 flex gap-4 text-[10px] text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full" style={{ background: TEAL }} />全アプローチ平均</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-indigo-600" />最適アプローチ適用時</span>
          </div>
        </Card>

        <div className="space-y-5 lg:col-span-5">
          <Card kicker="SaaS growth" title="導入店舗数の推移" right={<span className="font-mono text-sm font-semibold text-slate-800">ARR {yen(arr)}</span>}>
            <BarChart data={[...STORE_HISTORY.slice(0, -1), stores]} />
          </Card>
          <Card kicker="Live network" title="アクティビティ">
            <ul className="max-h-56 space-y-2 overflow-auto pr-1">
              {state.activity.slice(0, 8).map((a, i) => (
                <li key={a.id} className={`flex gap-2 text-xs ${i === 0 ? 'rise' : ''}`}>
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${a.kind === 'feedback' ? 'bg-teal-600' : a.kind === 'map' ? 'bg-indigo-500' : 'bg-slate-400'}`} />
                  <span className="flex-1 text-slate-700">{a.text}</span>
                  <span className="shrink-0 text-[10px] text-slate-400">{timeAgo(a.at)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="lg:col-span-12" kicker="Why this compounds" title="データ・フライホイール">
          <div className="grid gap-3 md:grid-cols-4">
            {[
              ['01', '感覚の入力', '顧客が 60 秒で「言葉にならない違和感」を描く。体験自体がセルフケアの気づきに。'],
              ['02', '施術への翻訳', '層・圧・可動域・禁忌へ自動変換。初回ヒアリングを 1/3 に短縮し、施術者の属人性を下げる。'],
              ['03', '変化の記録', '施術後スコアを構造化して回収。感覚パターン×アプローチ×結果の教師データが蓄積。'],
              ['04', '推奨精度の向上', 'データが増えるほど推奨が当たり、リピート率と導入店舗が増える。後発が追いつけない堀に。'],
            ].map(([n, h, t], i) => (
              <div key={n} className="relative rounded-xl bg-slate-50 p-4">
                <div className="font-mono text-[11px] font-semibold text-teal-700">{n}</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{h}</div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600">{t}</p>
                {i < 3 && <span className="absolute -right-2.5 top-1/2 hidden -translate-y-1/2 text-slate-300 md:block">▶</span>}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

function Row({ children, hot }: { children: React.ReactNode; hot?: boolean }) {
  return <div className={`col-span-3 grid grid-cols-subgrid items-center rounded-md ${hot ? 'flash' : ''}`}>{children}</div>
}

function Compare({ label, before, after, unit, max, invert }: { label: string; before: number; after: number; unit: string; max: number; invert?: boolean }) {
  const diff = after - before
  return (
    <div className="mb-3">
      <div className="mb-1.5 flex items-baseline justify-between text-xs"><span className="font-medium text-slate-700">{label}</span>
        <span className="font-mono font-semibold text-teal-700">{diff > 0 ? '+' : ''}{diff.toFixed(1)}{unit === '%' ? 'pt' : unit}{invert ? '（短縮）' : ''}</span></div>
      {[['導入前', before, '#94a3b8'], ['導入後', after, TEAL]].map(([k, v, c]) => (
        <div key={k as string} className="mb-1 flex items-center gap-2 text-[11px]">
          <span className="w-10 text-slate-500">{k}</span>
          <div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${((v as number) / max) * 100}%`, background: c as string }} /></div>
          <span className="w-12 text-right font-mono text-slate-700">{v}{unit}</span>
        </div>
      ))}
    </div>
  )
}

function AreaChart({ data, flashKey }: { data: { m: string; v: number }[]; flashKey: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 560, H = 200, pl = 44, pr = 12, pt = 14, pb = 24
  const max = Math.ceil(Math.max(...data.map((d) => d.v)) / 5000) * 5000
  const x = (i: number) => pl + (i * (W - pl - pr)) / (data.length - 1)
  const y = (v: number) => pt + (1 - v / max) * (H - pt - pb)
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.v)}`).join(' ')
  const area = `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`
  const last = data.length - 1
  const hi = hover ?? last
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHover(null)}>
        <defs><linearGradient id="ag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={TEAL} stopOpacity=".22" /><stop offset="1" stopColor={TEAL} stopOpacity="0" /></linearGradient></defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}><line x1={pl} x2={W - pr} y1={y(max * f)} y2={y(max * f)} stroke="#f1f5f9" />
            <text x={pl - 6} y={y(max * f) + 3} fontSize="9" textAnchor="end" fill="#94a3b8">{fmt(max * f / 1000)}k</text></g>
        ))}
        <path d={area} fill="url(#ag)" />
        <path d={line} fill="none" stroke={TEAL} strokeWidth="2" strokeLinejoin="round" />
        {data.map((d, i) => <text key={d.m} x={x(i)} y={H - 6} fontSize="9" textAnchor="middle" fill="#94a3b8">{d.m}</text>)}
        <line x1={x(hi)} x2={x(hi)} y1={pt} y2={y(0)} stroke="#cbd5e1" strokeDasharray="2 3" />
        <circle key={flashKey} cx={x(last)} cy={y(data[last].v)} r="9" fill={TEAL} opacity=".3" className="pulse-ring" />
        <circle cx={x(hi)} cy={y(data[hi].v)} r="4.5" fill={TEAL} stroke="white" strokeWidth="2" />
        {data.map((_, i) => <rect key={i} x={x(i) - (W - pl - pr) / (data.length - 1) / 2} y={pt} width={(W - pl - pr) / (data.length - 1)} height={H - pt - pb} fill="transparent" onMouseEnter={() => setHover(i)} />)}
      </svg>
      <div className="pointer-events-none absolute whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] text-white shadow-lg"
        style={{ left: `${(x(hi) / W) * 100}%`, top: `${(y(data[hi].v) / H) * 100}%`, transform: `translate(${hi > data.length * 0.7 ? '-110%' : '8%'}, ${hi > data.length * 0.7 ? '15%' : '-120%'})` }}>
        <div className="text-slate-400">{data[hi].m}{hi === last ? '（今月・Live）' : ''}</div>
        <div className="font-mono font-semibold">{fmt(data[hi].v)} サンプル</div>
      </div>
    </div>
  )
}

function BarChart({ data }: { data: number[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...data) * 1.1
  const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
  return (
    <div className="flex h-32 items-end gap-[2px]">
      {data.map((v, i) => (
        <div key={i} className="group relative flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          {(hover === i || (hover === null && i === data.length - 1)) && (
            <div className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[10px] text-white">{months[i]}：{v} 店舗</div>
          )}
          <div className="rounded-t-[4px] transition-all" style={{ height: `${(v / max) * 100}%`, background: i === data.length - 1 ? TEAL : hover === i ? '#5eead4' : '#99f6e4' }} />
          <div className="mt-1 text-center text-[8.5px] text-slate-400">{i % 2 === 0 || i === data.length - 1 ? months[i].replace('月', '') : ''}</div>
        </div>
      ))}
    </div>
  )
}
