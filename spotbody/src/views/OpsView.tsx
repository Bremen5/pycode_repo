import { useMemo, useState } from 'react'
import { BadgeJapaneseYen, CalendarCheck2, FilePlus2, Handshake, HandHelping, Send, Trophy, UserX } from 'lucide-react'
import { REFERRAL_FEE, TAKE_RATE } from '../data/seed'
import type { LedgerKind } from '../data/types'
import { clock, manYen, yen } from '../lib/format'
import { kpis, useStore } from '../store'
import { Panel, SectionTitle, useCountUp } from '../components/ui'

const C = { spot: '#00876C', gmv: '#B5761F', referral: '#6A4FB0' }

export function OpsView() {
  const { state } = useStore()
  const k = kpis(state)
  const jump = state.opsJump
  const revenue = useCountUp(k.revenue, k.revenue - jump.total)
  const referralRev = useCountUp(k.referralRevenue, k.referralRevenue - jump.referral)
  const gmv = useCountUp(k.gmv, k.gmv - jump.gmv)
  const spotRev = useCountUp(k.spotRevenue, k.spotRevenue - Math.round(jump.gmv * TAKE_RATE))
  const justReferred = jump.referral > 0

  const spotShare = k.spotRevenue / k.revenue

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-ink-soft">2026年12月1日〜8日・首都圏ネットワーク全体</p>
          <h1 className="font-display text-[28px] font-bold tracking-wide sm:text-[32px]">事業ダッシュボード</h1>
        </div>
        <p className="text-[13px] text-ink-faint">サロン・セラピストの操作がリアルタイムに反映されます</p>
      </div>

      {/* 収益ヒーロー */}
      <Panel className={`overflow-hidden ${justReferred ? 'anim-glow' : ''}`}>
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <p className="text-sm text-ink-soft">今月の運営収益</p>
            <p className="mt-1 font-display text-[44px] font-bold leading-none tracking-tight num sm:text-[58px]">{yen(revenue)}</p>
            {jump.total > 0 && (
              <p className="anim-bump mt-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-[13px] font-bold text-[#F0CE8F] num">
                前回の確認から +{yen(jump.total)}
              </p>
            )}
          </div>
          <div>
            <div className="flex h-4 gap-[2px] overflow-hidden rounded-[4px]" role="img" aria-label={`スポット手数料 ${Math.round(spotShare * 100)}%、本採用紹介料 ${Math.round((1 - spotShare) * 100)}%`}>
              <span className="h-full transition-[width] duration-700" style={{ width: `${spotShare * 100}%`, background: C.spot }} />
              <span className="h-full flex-1 transition-[width] duration-700" style={{ background: C.referral }} />
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-4 text-sm">
              <li>
                <span className="flex items-center gap-1.5 text-ink-soft"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.spot }} />スポット取引手数料</span>
                <span className="mt-0.5 block font-display text-[22px] font-bold num">{yen(spotRev)}</span>
                <span className="text-[12px] text-ink-faint num">GMV × テイクレート25%</span>
              </li>
              <li className={justReferred ? 'anim-bump' : ''}>
                <span className="flex items-center gap-1.5 text-ink-soft"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.referral }} />本採用紹介料</span>
                <span className="mt-0.5 block font-display text-[22px] font-bold num">{yen(referralRev)}</span>
                <span className="text-[12px] text-ink-faint num">{k.referrals}件 × {yen(REFERRAL_FEE)}</span>
              </li>
            </ul>
          </div>
        </div>
      </Panel>

      {/* KPI */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="GMV（流通総額）" value={manYen(gmv)} note={`日平均 ${manYen(k.gmv / 7.4)}`} accent={C.gmv} />
        <Kpi label="マッチング成立率" value={`${(k.matchRate * 100).toFixed(1)}%`} note={`応募 ${k.applications.toLocaleString()}件中 ${k.matched.toLocaleString()}件成立`} />
        <Kpi label="勤務完了" value={`${k.completed.toLocaleString()}回`} note={`公開枠 ${k.posted.toLocaleString()}件`} />
        <Kpi label="本採用成立" value={`${k.referrals}件`} note={k.offersOpen ? `返答待ちのオファー ${k.offersOpen}件` : '返答待ちのオファーなし'} accent={C.referral} highlight={justReferred} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Panel className="p-5 sm:p-6">
          <SectionTitle aside={<span className="text-[12px] text-ink-faint">12/8は本日11:30時点</span>}>日別GMV</SectionTitle>
          <DailyChart data={k.daily} />
        </Panel>
        <Panel className="p-5 sm:p-6">
          <SectionTitle>今月のファネル</SectionTitle>
          <Funnel
            steps={[
              { label: '募集公開', value: k.posted },
              { label: '応募', value: k.applications },
              { label: 'マッチング成立', value: k.matched },
              { label: '勤務完了', value: k.completed },
              { label: '本採用成立', value: k.referrals },
            ]}
          />
          <UnitEconomics />
        </Panel>
      </div>

      <Ledger />
    </div>
  )
}

function Kpi({ label, value, note, accent, highlight }: { label: string; value: string; note: string; accent?: string; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl border bg-surface px-5 py-4 ${highlight ? 'anim-glow border-plum/40' : 'border-line-soft'}`}>
      <dt className="flex items-center gap-1.5 text-[13px] text-ink-soft">
        {accent && <span className="h-2.5 w-2.5 rounded-sm" style={{ background: accent }} aria-hidden />}
        {label}
      </dt>
      <dd className="mt-1 font-display text-[26px] font-bold leading-tight num">{value}</dd>
      <dd className="mt-0.5 text-[12px] text-ink-faint">{note}</dd>
    </div>
  )
}

function DailyChart({ data }: { data: { date: string; base: number; live: number }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const H = 220
  const pad = { l: 44, r: 8, t: 12, b: 28 }
  const max = 1400000
  const iw = W - pad.l - pad.r
  const ih = H - pad.t - pad.b
  const bw = iw / data.length
  const y = (v: number) => pad.t + ih - (v / max) * ih
  const ticks = [0, 500000, 1000000]
  const hv = hover !== null ? data[hover] : null

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="日別GMVの棒グラフ">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#E5EAE5" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#7D8C87">{t === 0 ? '0' : `${t / 10000}万`}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const v = d.base + d.live
          const x = pad.l + i * bw + 3
          const w = bw - 6
          const top = y(v)
          const today = i === data.length - 1
          const dt = new Date(d.date + 'T00:00:00')
          const wk = dt.getDay()
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.l + i * bw} y={pad.t} width={bw} height={ih} fill={hover === i ? '#ECEFEB' : 'transparent'} />
              <path
                d={`M${x},${pad.t + ih} V${top + 4} Q${x},${top} ${x + 4},${top} H${x + w - 4} Q${x + w},${top} ${x + w},${top + 4} V${pad.t + ih} Z`}
                fill={C.gmv}
                fillOpacity={today ? 0.45 : 1}
                stroke={today ? C.gmv : 'none'}
                strokeDasharray={today ? '3 2' : undefined}
              />
              <text x={x + w / 2} y={H - 10} textAnchor="middle" fontSize="11" fill={wk === 0 || wk === 6 ? '#15302A' : '#7D8C87'} fontWeight={wk === 0 || wk === 6 ? 700 : 400}>
                {dt.getDate()}
              </text>
            </g>
          )
        })}
      </svg>
      {hv && hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-lg bg-ink px-3 py-2 text-[12px] text-white shadow-lg"
          style={{ left: `${((hover + 0.5) / data.length) * 88 + 6}%`, transform: 'translateX(-50%)' }}
        >
          <p className="text-white/60">{hv.date.slice(5).replace('-', '/')}{hover === data.length - 1 ? '（途中経過）' : ''}</p>
          <p className="font-bold num">{yen(hv.base + hv.live)}</p>
          {hv.live > 0 && <p className="text-[#F0CE8F] num">うちデモ内の取引 {yen(hv.live)}</p>}
        </div>
      )}
      <p className="mt-1 text-[12px] text-ink-faint">太字の日付は土日。週末の空きベッド開放で、平日比 約1.6倍の流通があります。</p>
    </div>
  )
}

function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const max = Math.max(...steps.map((s) => s.value))
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const last = i === steps.length - 1
        const pct = Math.max(1.5, (s.value / max) * 100)
        return (
          <li key={s.label} className="grid grid-cols-[116px_1fr_64px] items-center gap-3 text-sm">
            <span className="text-ink-soft">{s.label}</span>
            <span className="h-3 rounded-[4px] bg-line-soft">
              <span className="block h-full rounded-[4px] transition-[width] duration-700" style={{ width: `${pct}%`, background: last ? C.referral : '#15302A' }} />
            </span>
            <span className="text-right font-medium num">{s.value.toLocaleString()}</span>
          </li>
        )
      })}
    </ol>
  )
}

function UnitEconomics() {
  const equivalent = REFERRAL_FEE / TAKE_RATE
  return (
    <div className="mt-6 rounded-xl bg-plum-tint px-4 py-3 text-[13px] leading-relaxed text-plum-ink">
      本採用1件の紹介料 {yen(REFERRAL_FEE)} は、スポットGMV {yen(equivalent)}（平均報酬¥13,000で約{Math.round(equivalent / 13000)}回分）の手数料に相当します。
      スポットで相性を確かめてからの転換なので、サロンの採用コストは求人広告の平均（約¥450,000）を大きく下回ります。
    </div>
  )
}

const KIND: Record<LedgerKind, { icon: typeof Send; label: string; tone: string }> = {
  post: { icon: FilePlus2, label: '募集公開', tone: 'text-ink-soft bg-line-soft' },
  apply: { icon: HandHelping, label: '応募', tone: 'text-ink-soft bg-line-soft' },
  match: { icon: Handshake, label: 'マッチング', tone: 'text-euca bg-euca-tint' },
  complete: { icon: CalendarCheck2, label: '勤務完了', tone: 'text-amber-ink bg-amber-tint' },
  offer: { icon: Send, label: 'オファー', tone: 'text-plum-ink bg-plum-tint' },
  referral: { icon: Trophy, label: '本採用成立', tone: 'text-white bg-plum' },
  decline: { icon: UserX, label: '見送り・辞退', tone: 'text-ink-faint bg-line-soft' },
}

function Ledger() {
  const { state } = useStore()
  const [onlyMoney, setOnlyMoney] = useState(false)
  const rows = useMemo(() => state.ledger.filter((l) => !onlyMoney || l.revenue), [state.ledger, onlyMoney])
  return (
    <Panel className="p-5 sm:p-6">
      <SectionTitle
        aside={
          <label className="flex items-center gap-2 text-[13px] text-ink-soft">
            <input type="checkbox" checked={onlyMoney} onChange={(e) => setOnlyMoney(e.target.checked)} className="h-4 w-4 accent-[#0E6B57]" />
            収益が発生した取引のみ
          </label>
        }
      >
        取引ログ
      </SectionTitle>
      <ul className="thin-scroll max-h-[420px] divide-y divide-line-soft overflow-y-auto">
        {rows.map((l) => {
          const K = KIND[l.kind]
          const Icon = K.icon
          return (
            <li key={l.id} className="anim-rise flex items-center gap-3 py-3">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${K.tone}`}><Icon size={15} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-snug">{l.text}</p>
                <p className="text-[12px] text-ink-faint num">{clock(l.at)}・{K.label}</p>
              </div>
              {l.revenue ? (
                <div className="text-right">
                  <p className={`font-bold num ${l.kind === 'referral' ? 'text-plum' : 'text-euca'}`}>+{yen(l.revenue)}</p>
                  {l.gmv ? <p className="text-[11px] text-ink-faint num">GMV {yen(l.gmv)}</p> : <p className="text-[11px] text-ink-faint">紹介料</p>}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
      <p className="mt-3 flex items-center gap-1.5 text-[12px] text-ink-faint"><BadgeJapaneseYen size={13} aria-hidden />収益はサロンへの請求ベース。セラピストの報酬からは差し引きません。</p>
    </Panel>
  )
}
