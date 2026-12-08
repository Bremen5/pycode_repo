import { useMemo, useState } from 'react'
import { ArrowLeftRight, CalendarPlus, Check, CircleDollarSign, Handshake, MessageSquareText, Plus, Trophy, X } from 'lucide-react'
import { REFERRAL_FEE, TAKE_RATE, TODAY } from '../data/seed'
import type { Application, Condition, GenderPolicy, Job, JobReason, Rank, Salon, Technique, Therapist } from '../data/types'
import {
  addDays,
  COND_LABEL,
  dateLabel,
  estimate,
  hourLabel,
  PRESSURE_LABEL,
  RANK_VALUE,
  REASON_LABEL,
  TECH_LABEL,
  TECH_ORDER,
  timeAgo,
  timeRange,
  uid,
  yen,
} from '../lib/format'
import { getSalon, getTherapist, therapistStats, useStore, type State } from '../store'
import { Avatar, Button, Certified, Chip, DayBand, Empty, Modal, Panel, RankMark, SectionTitle, StarInput, Stars, Tag } from '../components/ui'

type Prefill = { date: string; start: number; end: number; reason: JobReason } | null

export function SalonView() {
  const { state } = useStore()
  const salon = getSalon(state.salonId)
  const [wizard, setWizard] = useState<Prefill | false>(false)
  const [tab, setTab] = useState<'jobs' | 'regular'>('jobs')

  const myJobs = state.jobs.filter((j) => j.salonId === salon.id && j.status !== 'closed')
  const appsFor = (j: Job) => state.applications.filter((a) => a.jobId === j.id)
  const waiting = myJobs.flatMap(appsFor).filter((a) => a.status === 'applied').length
  const monthDone = state.applications.filter((a) => {
    const j = state.jobs.find((x) => x.id === a.jobId)!
    return j.salonId === salon.id && a.status === 'completed' && (a.completedAt ?? '') >= '2026-12-01'
  })

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-ink-soft">{salon.access}・オーナー {salon.owner} 様</p>
          <h1 className="mt-0.5 font-display text-[28px] font-bold tracking-wide sm:text-[32px]">{salon.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <dl className="flex gap-6 text-sm">
            <div><dt className="text-ink-faint">公開中の募集</dt><dd className="font-display text-[20px] font-bold num">{myJobs.filter((j) => j.status === 'open').length}件</dd></div>
            <div><dt className="text-ink-faint">確認待ちの応募</dt><dd className={`font-display text-[20px] font-bold num ${waiting ? 'text-rose' : ''}`}>{waiting}名</dd></div>
            <div><dt className="text-ink-faint">今月のスポット稼働</dt><dd className="font-display text-[20px] font-bold num">{monthDone.length}回</dd></div>
          </dl>
          <Button size="lg" onClick={() => setWizard(null)}>
            <Plus size={18} /> スポット募集を作成
          </Button>
        </div>
      </div>

      <BedBoard salon={salon} state={state} onOpenSlot={(p) => setWizard(p)} />

      <div role="tablist" className="flex gap-6 border-b border-line">
        {(
          [
            ['jobs', '募集と応募者', waiting],
            ['regular', 'レギュラー候補', null],
          ] as const
        ).map(([k, label, n]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`-mb-px flex items-center gap-2 border-b-2 pb-2.5 text-[15px] ${tab === k ? 'border-ink font-bold' : 'border-transparent text-ink-soft hover:text-ink'}`}
          >
            {label}
            {n ? <span className="rounded-full bg-rose px-1.5 text-[11px] font-bold text-white num">{n}</span> : null}
          </button>
        ))}
      </div>

      {tab === 'jobs' ? <JobsAndApplicants salon={salon} jobs={myJobs} onCreate={() => setWizard(null)} /> : <RegularCandidates salon={salon} />}

      <Modal open={wizard !== false} onClose={() => setWizard(false)} title="スポット募集を作成" wide>
        {wizard !== false && <JobWizard salon={salon} prefill={wizard} onDone={() => setWizard(false)} />}
      </Modal>
    </div>
  )
}

/* ───────────── ベッド稼働ボード ───────────── */

/** 店舗IDから決定的に「予約で埋まっている時間」を生成 */
function bookedPattern(salonId: string, bed: number, open: number, close: number) {
  let h = 0
  for (const c of salonId + bed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const slots: boolean[] = []
  for (let t = open; t < close; t++) {
    h = (h * 1103515245 + 12345) >>> 0
    const busyBias = t >= 18 && t <= 21 ? 0.78 : t >= 12 && t <= 14 ? 0.6 : 0.45
    slots.push((h % 1000) / 1000 < busyBias)
  }
  // 末尾のベッドほど空きやすい（欠員・人手不足の表現）
  if (bed >= 2) for (let i = 0; i < slots.length; i++) if ((i + bed) % 3 === 0) slots[i] = false
  return slots
}

const AVG_TICKET = 6600 // 60分あたり客単価
const FILL = 0.65 // 開放した空き枠の想定予約率

function BedBoard({ salon, state, onOpenSlot }: { salon: Salon; state: State; onOpenSlot: (p: Prefill) => void }) {
  const hours = Array.from({ length: salon.close - salon.open }, (_, i) => salon.open + i)
  const beds = Math.min(salon.beds, 6)
  const todaysSpot = state.jobs.filter((j) => j.salonId === salon.id && j.date === TODAY && j.status !== 'closed')
  const rows = Array.from({ length: beds }, (_, b) => {
    const booked = bookedPattern(salon.id, b, salon.open, salon.close)
    // 当日のスポット募集は最終行のベッドに割り当てて表示
    const spot = hours.map((h) => (b === beds - 1 ? todaysSpot.find((j) => h >= j.start && h < j.end) : undefined))
    return { booked, spot }
  })
  const freeHours = rows.reduce((s, r) => s + r.booked.filter((x, i) => !x && !r.spot[i]).length, 0)

  // 最も長く連続して空いている枠（＝開放のおすすめ）
  let best = { bed: -1, start: 0, len: 0 }
  rows.forEach((r, b) => {
    let run = 0
    r.booked.forEach((x, i) => {
      run = !x && !r.spot[i] ? run + 1 : 0
      if (run > best.len) best = { bed: b, start: i - run + 1, len: run }
    })
  })

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-line-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-[19px] font-bold">今日のベッド稼働</h2>
          <p className="text-[13px] text-ink-soft">
            予約の入っていない時間が {freeHours}時間 あります。空き枠を開放すると、見込み売上は
            <span className="mx-1 font-bold text-amber-ink num">+{yen(freeHours * AVG_TICKET * FILL)}</span>
            （客単価{yen(AVG_TICKET)}・予約率{FILL * 100}%想定）
          </p>
        </div>
        {best.len >= 2 && (
          <Button
            variant="quiet"
            size="sm"
            onClick={() => onOpenSlot({ date: TODAY, start: salon.open + best.start, end: salon.open + best.start + best.len, reason: 'open_bed' })}
          >
            <CalendarPlus size={15} /> {hourLabel(salon.open + best.start)}〜{hourLabel(salon.open + best.start + best.len)} の空きを開放
          </Button>
        )}
      </div>
      <div className="thin-scroll overflow-x-auto px-5 py-4">
        <table className="w-full min-w-[640px] border-separate" style={{ borderSpacing: '2px' }}>
          <thead>
            <tr>
              <th className="w-16" />
              {hours.map((h) => (
                <th key={h} className="pb-1 text-left text-[11px] font-normal text-ink-faint num">{h >= 24 ? h - 24 : h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, b) => (
              <tr key={b}>
                <th className="pr-2 text-left text-[12px] font-normal text-ink-soft whitespace-nowrap">ベッド{b + 1}</th>
                {hours.map((h, i) => {
                  const spot = r.spot[i]
                  const booked = r.booked[i]
                  if (spot)
                    return (
                      <td key={h} title={`スポット：${spot.title}`} className="h-7 rounded-[4px] bg-amber" />
                    )
                  return booked ? (
                    <td key={h} className="h-7 rounded-[4px] bg-ink/80" title="予約あり" />
                  ) : (
                    <td key={h} className="h-7 p-0">
                      <button
                        className="h-7 w-full rounded-[4px] border border-dashed border-euca/40 bg-euca-tint/50 transition-colors hover:bg-euca-tint"
                        title={`${hourLabel(h)}〜 の空きを開放`}
                        aria-label={`ベッド${b + 1} ${hourLabel(h)}から2時間の空きを開放する`}
                        onClick={() => onOpenSlot({ date: TODAY, start: h, end: Math.min(h + 3, salon.close), reason: 'open_bed' })}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 flex flex-wrap gap-4 text-[12px] text-ink-soft">
          <Legend className="bg-ink/80" label="予約あり" />
          <Legend className="bg-amber" label="スポットセラピスト稼働枠" />
          <Legend className="border border-dashed border-euca/50 bg-euca-tint/60" label="空き（クリックで募集を作成）" />
          {salon.beds > beds && <span className="text-ink-faint">ほか{salon.beds - beds}床は省略</span>}
        </div>
      </div>
    </Panel>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-5 rounded-[3px] ${className}`} aria-hidden />
      {label}
    </span>
  )
}

/* ───────────── 募集と応募者 ───────────── */

function JobsAndApplicants({ salon, jobs, onCreate }: { salon: Salon; jobs: Job[]; onCreate: () => void }) {
  const { state } = useStore()
  const sorted = [...jobs].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const [sel, setSel] = useState<string | null>(null)
  const job = sorted.find((j) => j.id === sel) ?? sorted.find((j) => state.applications.some((a) => a.jobId === j.id && a.status === 'applied')) ?? sorted[0]

  if (!sorted.length)
    return (
      <Empty
        title={`${salon.name}の募集はまだありません`}
        body="上のベッド稼働ボードで空き時間を選ぶか、スポット募集を作成すると、近くのセラピストに即時公開されます。"
        action={<Button onClick={onCreate}><Plus size={16} /> スポット募集を作成</Button>}
      />
    )

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <ul className="space-y-2">
        {sorted.map((j) => {
          const apps = state.applications.filter((a) => a.jobId === j.id)
          const pending = apps.filter((a) => a.status === 'applied').length
          const active = job?.id === j.id
          return (
            <li key={j.id}>
              <button
                onClick={() => setSel(j.id)}
                aria-current={active}
                className={`w-full rounded-xl border p-3.5 text-left transition-colors ${active ? 'border-ink bg-surface' : 'border-line-soft bg-surface/60 hover:border-line'}`}
              >
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-ink-soft num">{dateLabel(j.date)}　{timeRange(j)}</span>
                  {j.status === 'filled' ? <Tag tone="euca">充足</Tag> : pending ? <Tag tone="rose">確認待ち {pending}</Tag> : <Tag>募集中</Tag>}
                </div>
                <p className="mt-1 text-sm font-bold leading-snug">{j.title}</p>
                <p className="mt-1 text-[12px] text-ink-faint">応募 {apps.length}名・募集 {j.headcount}名・{REASON_LABEL[j.reason]}</p>
              </button>
            </li>
          )
        })}
      </ul>
      {job && <ApplicantBoard job={job} />}
    </div>
  )
}

function techRank(t: Therapist, techs: Technique[]) {
  let best: { rank: Rank; certified: boolean; tech: Technique } | null = null
  for (const tech of techs) {
    const s = t.skills.find((x) => x.tech === tech)
    if (s && (!best || RANK_VALUE[s.rank] > RANK_VALUE[best.rank])) best = { rank: s.rank, certified: s.certified, tech }
  }
  return best
}

function ApplicantBoard({ job }: { job: Job }) {
  const { state, dispatch } = useStore()
  const [completing, setCompleting] = useState<Application | null>(null)
  const apps = state.applications.filter((a) => a.jobId === job.id)
  const pending = apps.filter((a) => a.status === 'applied')
  const approved = apps.filter((a) => a.status === 'approved' || a.status === 'completed')
  const declined = apps.filter((a) => a.status === 'declined')

  const rows = pending.map((a) => {
    const t = getTherapist(a.therapistId)
    const st = therapistStats(state, t.id)
    const here = st.done.filter((d) => state.jobs.find((j) => j.id === d.jobId)?.salonId === job.salonId)
    return { a, t, st, here, rank: techRank(t, job.techniques) }
  })
  const max = {
    rank: Math.max(0, ...rows.map((r) => (r.rank ? RANK_VALUE[r.rank.rank] : 0))),
    years: Math.max(0, ...rows.map((r) => r.t.years)),
    rating: Math.max(0, ...rows.map((r) => r.st.rating)),
    repeat: Math.max(0, ...rows.map((r) => r.t.repeatRate)),
  }
  const best = (on: boolean) => (on && rows.length > 1 ? 'font-bold text-euca' : '')

  return (
    <div className="min-w-0 space-y-6">
      <Panel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[13px] text-ink-soft num">{dateLabel(job.date)}　{timeRange(job)}・{REASON_LABEL[job.reason]}</p>
            <h2 className="mt-0.5 font-display text-[20px] font-bold">{job.title}</h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {job.techniques.map((t) => <Tag key={t} tone="euca">{TECH_LABEL[t]}</Tag>)}
              <Tag>圧：{PRESSURE_LABEL[job.pressure]}</Tag>
              {job.requiredRank && <Tag tone="plum">実技審査{job.requiredRank}以上</Tag>}
            </div>
          </div>
          <div className="text-right">
            <p className="text-[12px] text-ink-faint">1名あたり支払見込み</p>
            <p className="font-display text-[22px] font-bold num">{yen(estimate(job) * (1 + TAKE_RATE))}</p>
            <p className="text-[12px] text-ink-faint num">報酬 {yen(estimate(job))}＋手数料25%</p>
          </div>
        </div>
      </Panel>

      <section>
        <SectionTitle aside={rows.length > 1 && <span className="inline-flex items-center gap-1 text-[12px] text-ink-faint"><ArrowLeftRight size={13} aria-hidden />緑字は応募者の中で最も高い値</span>}>
          応募者の比較
        </SectionTitle>
        {rows.length === 0 ? (
          <Empty title="確認待ちの応募はありません" body={approved.length ? '確定したセラピストは下に表示しています。' : '公開から平均38分で最初の応募が届きます。'} />
        ) : (
          <div className="thin-scroll overflow-x-auto rounded-2xl border border-line-soft bg-surface">
            <table className="w-full min-w-[880px] text-sm [&_th]:whitespace-nowrap">
              <thead>
                <tr className="border-b border-line-soft text-left text-[12px] text-ink-faint">
                  <th className="px-4 py-3 font-normal">セラピスト</th>
                  <th className="px-3 py-3 font-normal">該当手技のランク</th>
                  <th className="px-3 py-3 font-normal">経験</th>
                  <th className="px-3 py-3 font-normal">店舗評価</th>
                  <th className="px-3 py-3 font-normal">リピート率</th>
                  <th className="px-3 py-3 font-normal">当店での実績</th>
                  <th className="px-4 py-3 font-normal text-right">判断</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ a, t, st, here, rank }) => (
                  <tr key={a.id} className="anim-fade border-b border-line-soft align-top last:border-0">
                    <td className="px-4 py-4">
                      <div className="flex items-start gap-3">
                        <Avatar t={t} size={38} />
                        <div className="min-w-0">
                          <p className="font-bold">{t.name}</p>
                          <p className="text-[12px] text-ink-faint">{t.gender === 'female' ? '女性' : '男性'}・{t.age}歳・{t.home}</p>
                          {a.message && (
                            <p className="mt-1.5 flex max-w-[260px] gap-1 text-[12px] leading-relaxed text-ink-soft">
                              <MessageSquareText size={13} className="mt-0.5 shrink-0" aria-hidden />
                              {a.message}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-ink-faint">{timeAgo(a.appliedAt)}に応募</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      {rank ? (
                        <div className="flex items-center gap-2">
                          <RankMark rank={rank.rank} size="sm" />
                          <div className={best(RANK_VALUE[rank.rank] === max.rank)}>
                            <p className="whitespace-nowrap text-[13px]">{TECH_LABEL[rank.tech]}</p>
                            {rank.certified ? <Certified /> : <p className="text-[11px] text-ink-faint">自己申告</p>}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[13px] text-ink-faint">該当なし</span>
                      )}
                    </td>
                    <td className={`px-3 py-4 num ${best(t.years === max.years)}`}>{t.years}年</td>
                    <td className="px-3 py-4">
                      <span className={`num ${best(st.rating === max.rating)}`}>{st.rating.toFixed(1)}</span>
                      <div><Stars value={st.rating} size={11} /></div>
                      <span className="text-[11px] text-ink-faint">稼働{st.completed}回</span>
                    </td>
                    <td className={`px-3 py-4 num ${best(t.repeatRate === max.repeat)}`}>{t.repeatRate}%</td>
                    <td className="px-3 py-4">
                      {here.length ? (
                        <span className="text-[13px]">
                          {here.length}回稼働
                          <span className="block text-[11px] text-ink-faint">平均 ★{(here.reduce((s, h) => s + (h.stars ?? 0), 0) / here.length).toFixed(1)}</span>
                        </span>
                      ) : (
                        <span className="text-[13px] text-ink-faint">初めて</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'decide', appId: a.id, decision: 'declined' })}>見送り</Button>
                        <Button size="sm" onClick={() => dispatch({ type: 'decide', appId: a.id, decision: 'approved' })} disabled={job.status === 'filled'}>
                          <Check size={14} /> 承認
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {approved.length > 0 && (
        <section>
          <SectionTitle>確定したセラピスト</SectionTitle>
          <ul className="space-y-2">
            {approved.map((a) => {
              const t = getTherapist(a.therapistId)
              return (
                <li key={a.id} className="anim-rise flex flex-wrap items-center gap-3 rounded-xl border border-line-soft bg-surface px-4 py-3">
                  <Avatar t={t} size={34} />
                  <div className="flex-1">
                    <p className="font-bold">{t.name}</p>
                    <p className="text-[12px] text-ink-soft">{a.status === 'completed' ? `勤務完了・報酬 ${yen(a.reward ?? 0)} 確定` : `${dateLabel(job.date)} ${timeRange(job)} に来店予定`}</p>
                  </div>
                  {a.status === 'approved' ? (
                    <Button size="sm" variant="quiet" onClick={() => setCompleting(a)}>勤務完了を記録</Button>
                  ) : (
                    <Tag tone="euca"><Check size={12} /> 完了</Tag>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-[12px] text-ink-faint">デモでは勤務日を待たずに完了を記録できます。完了するとGMVと手数料収益が運営ダッシュボードに計上されます。</p>
        </section>
      )}

      {declined.length > 0 && <p className="text-[12px] text-ink-faint">見送り：{declined.map((a) => getTherapist(a.therapistId).name).join('、')}</p>}

      <Modal open={!!completing} onClose={() => setCompleting(null)} title="勤務完了の記録">
        {completing && <CompleteForm app={completing} job={job} onDone={() => setCompleting(null)} />}
      </Modal>
    </div>
  )
}

function CompleteForm({ app, job, onDone }: { app: Application; job: Job; onDone: () => void }) {
  const { dispatch } = useStore()
  const t = getTherapist(app.therapistId)
  const [stars, setStars] = useState(5)
  const [review, setReview] = useState('予約4件すべてで満足度が高く、スタッフとの連携もスムーズでした。')
  const reward = estimate(job)
  return (
    <div className="p-6 sm:p-7">
      <h2 className="font-display text-[22px] font-bold">{t.name}さんの勤務完了を記録</h2>
      <p className="mt-1 text-sm text-ink-soft">{dateLabel(job.date)}　{timeRange(job)}</p>
      <dl className="mt-5 space-y-1.5 rounded-xl bg-mineral p-4 text-sm num">
        <div className="flex justify-between"><dt className="text-ink-soft">セラピスト報酬</dt><dd>{yen(reward)}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-soft">SpotBody手数料（25%）</dt><dd>{yen(reward * TAKE_RATE)}</dd></div>
        <div className="flex justify-between border-t border-line pt-1.5 font-bold"><dt>お支払い合計</dt><dd>{yen(reward * (1 + TAKE_RATE))}</dd></div>
      </dl>
      <div className="mt-5">
        <p className="mb-1 text-[13px] font-bold">施術の評価</p>
        <StarInput value={stars} onChange={setStars} />
      </div>
      <label className="mt-4 block text-[13px] font-bold" htmlFor="rv">セラピストへのコメント</label>
      <textarea id="rv" rows={3} value={review} onChange={(e) => setReview(e.target.value)} className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm outline-none focus:border-euca" />
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>キャンセル</Button>
        <Button
          onClick={() => {
            dispatch({ type: 'complete', appId: app.id, stars, review })
            onDone()
          }}
        >
          完了を記録して報酬を確定
        </Button>
      </div>
    </div>
  )
}

/* ───────────── レギュラー候補 ───────────── */

function RegularCandidates({ salon }: { salon: Salon }) {
  const { state, dispatch } = useStore()
  const [offerFor, setOfferFor] = useState<Therapist | null>(null)

  const candidates = useMemo(() => {
    const map = new Map<string, Application[]>()
    for (const a of state.applications) {
      if (a.status !== 'completed') continue
      const j = state.jobs.find((x) => x.id === a.jobId)
      if (j?.salonId !== salon.id) continue
      map.set(a.therapistId, [...(map.get(a.therapistId) ?? []), a])
    }
    return [...map.entries()]
      .map(([id, done]) => {
        const avg = done.reduce((s, d) => s + (d.stars ?? 0), 0) / done.length
        const t = getTherapist(id)
        // 相性スコア：当店評価(60%)＋稼働回数(25%)＋リピート率(15%)
        const score = Math.round((avg / 5) * 60 + Math.min(done.length, 4) / 4 * 25 + (t.repeatRate / 100) * 15)
        return { t, done, avg, score }
      })
      .sort((a, b) => b.score - a.score)
  }, [state.applications, state.jobs, salon.id])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 rounded-2xl bg-plum-tint px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-plum-ink">
          スポット勤務で相性を確かめたセラピストに、レギュラー契約・本採用のオファーを送れます。
          成立時のみ紹介料 <span className="font-bold num">{yen(REFERRAL_FEE)}</span>／名。求人広告費はかかりません。
        </p>
      </div>
      {candidates.length === 0 ? (
        <Empty title="レギュラー候補はまだいません" body="スポット勤務が完了したセラピストが、ここに相性スコア順で表示されます。" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {candidates.map(({ t, done, avg, score }) => {
            const offer = state.offers.find((o) => o.salonId === salon.id && o.therapistId === t.id)
            const last = [...done].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))[0]
            return (
              <Panel key={t.id} className={`p-5 ${offer?.status === 'accepted' ? 'border-plum/40' : ''}`}>
                <div className="flex items-start gap-4">
                  <Avatar t={t} size={48} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-[19px] font-bold">{t.name}</p>
                        <p className="text-[12px] text-ink-soft">{t.headline}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-ink-faint">相性スコア</p>
                        <p className="font-display text-[26px] font-bold leading-none text-plum num">{score}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft">
                      <span>当店で <b className="text-ink num">{done.length}</b> 回稼働</span>
                      <span className="inline-flex items-center gap-1">当店評価 <Stars value={avg} size={11} /> <b className="text-ink num">{avg.toFixed(1)}</b></span>
                      <span>リピート率 <b className="text-ink num">{t.repeatRate}%</b></span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {t.skills.filter((s) => s.certified).map((s) => (
                        <span key={s.tech} className="inline-flex items-center gap-1 text-[12px] text-ink-soft"><RankMark rank={s.rank} size="sm" />{TECH_LABEL[s.tech]}</span>
                      ))}
                    </div>
                    {last?.review && <p className="mt-3 border-l-2 border-line pl-3 text-[13px] leading-relaxed text-ink-soft">「{last.review}」</p>}
                    <div className="mt-4">
                      {!offer ? (
                        <Button variant="plum" onClick={() => setOfferFor(t)}>
                          <Handshake size={16} /> レギュラーオファーを送る
                        </Button>
                      ) : offer.status === 'sent' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Tag tone="plum">オファー送信済み・返答待ち</Tag>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              dispatch({ type: 'persona', therapistId: t.id })
                              dispatch({ type: 'role', role: 'therapist' })
                            }}
                          >
                            {t.name.split(' ')[0]}さんの画面で確認する
                          </Button>
                        </div>
                      ) : offer.status === 'accepted' ? (
                        <p className="inline-flex items-center gap-1.5 text-sm font-bold text-plum"><Trophy size={16} aria-hidden />本採用が成立しました（{offer.contract}）</p>
                      ) : (
                        <Tag>辞退されました</Tag>
                      )}
                    </div>
                  </div>
                </div>
              </Panel>
            )
          })}
        </div>
      )}
      <Modal open={!!offerFor} onClose={() => setOfferFor(null)} title="レギュラーオファー">
        {offerFor && <OfferForm salon={salon} t={offerFor} onDone={() => setOfferFor(null)} />}
      </Modal>
    </div>
  )
}

function OfferForm({ salon, t, onDone }: { salon: Salon; t: Therapist; onDone: () => void }) {
  const { dispatch } = useStore()
  const [contract, setContract] = useState<'業務委託レギュラー' | '正社員・本採用'>('業務委託レギュラー')
  const [days, setDays] = useState(2)
  const [terms, setTerms] = useState('歩合率45%（60分 ¥3,000〜）・指名バック ¥800・交通費全額・シフトは月単位で相談')
  const [message, setMessage] = useState(`${t.name.split(' ')[0]}さん、先日はありがとうございました。お客様とスタッフからの評判がとても良く、ぜひ継続してお力をお借りしたいと考えています。`)
  return (
    <div className="p-6 sm:p-7">
      <p className="text-[13px] text-plum-ink">{salon.name} から</p>
      <h2 className="font-display text-[22px] font-bold">{t.name}さんへのオファー</h2>
      <fieldset className="mt-5">
        <legend className="mb-2 text-[13px] font-bold">契約形態</legend>
        <div className="grid grid-cols-2 gap-2">
          {(['業務委託レギュラー', '正社員・本採用'] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={contract === c}
              onClick={() => setContract(c)}
              className={`rounded-xl border px-3 py-3 text-left text-sm ${contract === c ? 'border-plum bg-plum-tint font-bold text-plum-ink' : 'border-line'}`}
            >
              {c}
              <span className="mt-0.5 block text-[12px] font-normal text-ink-soft">{c === '業務委託レギュラー' ? '固定曜日で継続稼働' : '雇用契約・社会保険あり'}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-4">
        <p className="mb-2 text-[13px] font-bold">希望する稼働日数</p>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((d) => <Chip key={d} active={days === d} onClick={() => setDays(d)}>週{d}日</Chip>)}
        </div>
      </div>
      <label className="mt-4 block text-[13px] font-bold" htmlFor="terms">報酬・条件</label>
      <textarea id="terms" rows={2} value={terms} onChange={(e) => setTerms(e.target.value)} className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm outline-none focus:border-plum" />
      <label className="mt-3 block text-[13px] font-bold" htmlFor="om">メッセージ</label>
      <textarea id="om" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm outline-none focus:border-plum" />
      <p className="mt-4 flex items-start gap-2 rounded-xl bg-mineral px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
        <CircleDollarSign size={16} className="mt-0.5 shrink-0 text-plum" aria-hidden />
        {t.name}さんが承諾した時点で本採用成立となり、紹介料 {yen(REFERRAL_FEE)} を請求します。辞退された場合の費用はかかりません。
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>キャンセル</Button>
        <Button
          variant="plum"
          onClick={() => {
            dispatch({ type: 'offer', offer: { salonId: salon.id, therapistId: t.id, contract, daysPerWeek: days, terms, message } })
            onDone()
          }}
        >
          <Handshake size={16} /> オファーを送信
        </Button>
      </div>
    </div>
  )
}

/* ───────────── 募集作成ウィザード ───────────── */

const STEP_TITLES = ['目的と日時', '手技と求める人材', '報酬と公開'] as const

function JobWizard({ salon, prefill, onDone }: { salon: Salon; prefill: Prefill; onDone: () => void }) {
  const { dispatch } = useStore()
  const [step, setStep] = useState(0)
  const [reason, setReason] = useState<JobReason>(prefill?.reason ?? 'absence')
  const [date, setDate] = useState(prefill?.date ?? TODAY)
  const [start, setStart] = useState(prefill?.start ?? 17)
  const [end, setEnd] = useState(prefill?.end ?? 22)
  const [techs, setTechs] = useState<Set<Technique>>(new Set(['momi']))
  const [pressure, setPressure] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [gender, setGender] = useState<GenderPolicy>('male_welcome')
  const [rank, setRank] = useState<Rank | ''>('')
  const [headcount, setHeadcount] = useState(1)
  const [conds, setConds] = useState<Set<Condition>>(new Set(['transport']))
  const [perUnit, setPerUnit] = useState(2800)
  const [units, setUnits] = useState(Math.max(1, Math.round((end - start) * 0.8)))
  const [minG, setMinG] = useState(9000)
  const [note, setNote] = useState('')

  const autoTitle = `${reason === 'absence' && date === TODAY ? '当日欠員　' : isWeekendDate(date) ? '週末　' : ''}${[...techs].map((t) => TECH_LABEL[t]).join('・') || '施術'}${reason === 'open_bed' ? 'の空きベッド開放' : reason === 'trial' ? '　本採用前提のお試し' : 'ヘルプ'}`
  const [title, setTitle] = useState('')
  const finalTitle = title || autoTitle

  const conditions: Condition[] = [
    ...(minG > 0 ? (['min_guarantee'] as const) : []),
    ...(gender === 'male_welcome' ? (['male_ok'] as const) : []),
    ...(reason === 'trial' ? (['trial'] as const) : []),
    ...[...conds].filter((c) => c !== 'male_ok' && c !== 'min_guarantee' && c !== 'trial'),
  ]

  const job: Job = {
    id: uid('j'),
    salonId: salon.id,
    title: finalTitle,
    date,
    start,
    end,
    reason,
    techniques: [...techs],
    conditions,
    genderPolicy: gender,
    pressure,
    policy: salon.concept,
    clientele: salon.clientele,
    serviceStyle: '店舗の接客マニュアルに沿って対応します。受付・会計は店舗スタッフが行います。',
    amenities: ['施術着', 'タオル・リネン類', ...(conds.has('linen') ? ['施術用オイル'] : []), salon.roomStyle],
    pay: { perUnit, expectedUnits: units, minGuarantee: minG || undefined },
    requiredRank: rank || undefined,
    headcount,
    status: 'open',
    postedAt: new Date().toISOString().slice(0, 19),
    note: note || undefined,
  }
  const reward = estimate(job)
  const valid = techs.size > 0 && end > start

  const dates = Array.from({ length: 7 }, (_, i) => addDays(TODAY, i))
  const hourOpts = Array.from({ length: salon.close - salon.open + 1 }, (_, i) => salon.open + i)

  return (
    <div>
      <div className="border-b border-line-soft px-6 pb-4 pt-6 sm:px-8">
        <p className="text-[13px] text-ink-soft">{salon.name}</p>
        <h2 className="font-display text-[22px] font-bold">スポット募集を作成</h2>
        <ol className="mt-4 flex gap-2" aria-label="作成ステップ">
          {STEP_TITLES.map((s, i) => (
            <li key={s} className="flex-1">
              <div className={`h-1 rounded-full ${i <= step ? 'bg-euca' : 'bg-line'}`} />
              <p className={`mt-1.5 text-[12px] ${i === step ? 'font-bold text-ink' : 'text-ink-faint'}`}>
                {i + 1}. {s}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-6 px-6 py-6 sm:px-8 md:grid-cols-[1fr_260px]">
        <div className="space-y-5">
          {step === 0 && (
            <>
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold">募集の目的</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(
                    [
                      ['absence', '欠員補充', '急な休みや退職の穴埋め'],
                      ['open_bed', '空きベッド開放', '空いている時間を売上に'],
                      ['trial', 'お試し稼働', '本採用前に相性を確認'],
                    ] as const
                  ).map(([k, l, d]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={reason === k}
                      onClick={() => setReason(k)}
                      className={`rounded-xl border p-3 text-left ${reason === k ? 'border-euca bg-euca-tint' : 'border-line hover:border-ink-faint'}`}
                    >
                      <p className="text-sm font-bold">{l}</p>
                      <p className="mt-0.5 text-[12px] text-ink-soft">{d}</p>
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold">勤務日</legend>
                <div className="flex flex-wrap gap-1.5">
                  {dates.map((d) => <Chip key={d} active={date === d} onClick={() => setDate(d)}>{dateLabel(d)}</Chip>)}
                </div>
              </fieldset>
              <div className="flex flex-wrap items-end gap-3">
                <Select label="開始" value={start} onChange={(v) => setStart(v)} options={hourOpts.slice(0, -1)} />
                <span className="pb-2.5 text-ink-faint">〜</span>
                <Select label="終了" value={end} onChange={(v) => { setEnd(v); setUnits(Math.max(1, Math.round((v - start) * 0.8))) }} options={hourOpts.filter((h) => h > start)} />
              </div>
              <DayBand start={start} end={end} />
            </>
          )}

          {step === 1 && (
            <>
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold">必要な手技（複数選択）</legend>
                <div className="flex flex-wrap gap-1.5">
                  {TECH_ORDER.map((t) => (
                    <Chip key={t} active={techs.has(t)} onClick={() => setTechs(toggleSet(techs, t))}>{TECH_LABEL[t]}</Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold">求める圧</legend>
                <div className="flex flex-wrap gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((p) => <Chip key={p} active={pressure === p} onClick={() => setPressure(p)}>{PRESSURE_LABEL[p]}</Chip>)}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold">セラピストの性別</legend>
                <div className="flex flex-wrap gap-1.5">
                  <Chip active={gender === 'male_welcome'} onClick={() => setGender('male_welcome')}>男性セラピスト歓迎</Chip>
                  <Chip active={gender === 'any'} onClick={() => setGender('any')}>性別不問</Chip>
                  <Chip active={gender === 'female_only'} onClick={() => setGender('female_only')}>女性セラピスト限定</Chip>
                </div>
                {gender === 'female_only' && <p className="mt-1.5 text-[12px] text-ink-faint">女性専用サロンなど、お客様の安心のために必要な場合に設定できます。</p>}
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold">実技審査の条件</legend>
                <div className="flex flex-wrap gap-1.5">
                  <Chip active={rank === ''} onClick={() => setRank('')}>指定なし</Chip>
                  <Chip active={rank === 'A'} onClick={() => setRank('A')}>A以上</Chip>
                  <Chip active={rank === 'S'} onClick={() => setRank('S')}>Sのみ</Chip>
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold">店舗の環境</legend>
                <div className="flex flex-wrap gap-1.5">
                  {(['linen', 'private', 'transport'] as const).map((c) => (
                    <Chip key={c} active={conds.has(c)} onClick={() => setConds(toggleSet(conds, c))}>{COND_LABEL[c]}</Chip>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <NumField label="60分あたりの歩合" value={perUnit} step={100} onChange={setPerUnit} suffix="円" />
                <NumField label="想定施術本数" value={units} step={1} onChange={setUnits} suffix="本" />
                <NumField label="最低保証（0で無し）" value={minG} step={1000} onChange={setMinG} suffix="円" />
                <NumField label="募集人数" value={headcount} step={1} onChange={(v) => setHeadcount(Math.max(1, v))} suffix="名" />
              </div>
              <div>
                <label htmlFor="ttl" className="text-[13px] font-bold">募集タイトル</label>
                <input id="ttl" value={title} placeholder={autoTitle} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-10 w-full rounded-[10px] border border-line bg-white px-3 text-sm outline-none focus:border-euca" />
              </div>
              <div>
                <label htmlFor="nt" className="text-[13px] font-bold">セラピストへの補足（任意）</label>
                <textarea id="nt" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="例：入店15分前にお越しください。駐輪場あり。" className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm outline-none focus:border-euca" />
              </div>
              <p className="text-[12px] text-ink-faint">施術方針・客層・設備は店舗プロフィールから自動で反映されます。</p>
            </>
          )}
        </div>

        <aside className="space-y-3">
          <p className="text-[12px] text-ink-faint">セラピストにはこう表示されます</p>
          <div className="rounded-xl border border-line-soft bg-white p-4">
            <p className="text-[12px] text-ink-soft">{salon.name}・{REASON_LABEL[reason]}</p>
            <p className="mt-1 text-sm font-bold leading-snug">{finalTitle}</p>
            <p className="mt-1 text-[12px] text-ink-soft num">{dateLabel(date)}　{timeRange({ start, end })}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {[...techs].map((t) => <Tag key={t} tone="euca">{TECH_LABEL[t]}</Tag>)}
            </div>
            <p className="mt-3 font-display text-[22px] font-bold text-amber-ink num">{yen(reward)}</p>
            <p className="text-[11px] text-ink-faint">報酬見込み</p>
          </div>
          <dl className="space-y-1 rounded-xl bg-mineral p-4 text-[13px] num">
            <div className="flex justify-between"><dt className="text-ink-soft">報酬見込み × {headcount}名</dt><dd>{yen(reward * headcount)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">手数料 25%</dt><dd>{yen(reward * headcount * TAKE_RATE)}</dd></div>
            <div className="flex justify-between border-t border-line pt-1 font-bold"><dt>お支払い見込み</dt><dd>{yen(reward * headcount * (1 + TAKE_RATE))}</dd></div>
            <div className="flex justify-between pt-1 text-euca"><dt>想定売上（客単価{yen(AVG_TICKET)}）</dt><dd>{yen(units * AVG_TICKET * headcount)}</dd></div>
          </dl>
        </aside>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line-soft px-6 py-4 sm:px-8">
        <Button variant="ghost" onClick={() => (step === 0 ? onDone() : setStep(step - 1))}>
          {step === 0 ? <><X size={15} /> やめる</> : '戻る'}
        </Button>
        {step < 2 ? (
          <Button onClick={() => setStep(step + 1)} disabled={!valid}>次へ：{STEP_TITLES[step + 1]}</Button>
        ) : (
          <Button
            disabled={!valid}
            onClick={() => {
              dispatch({ type: 'post', job })
              onDone()
            }}
          >
            募集を公開する
          </Button>
        )}
      </div>
    </div>
  )
}

function isWeekendDate(iso: string) {
  const w = new Date(iso + 'T00:00:00').getDay()
  return w === 0 || w === 6
}

function toggleSet<T>(s: Set<T>, v: T) {
  const n = new Set(s)
  if (n.has(v)) n.delete(v)
  else n.add(v)
  return n
}

function Select({ label, value, onChange, options }: { label: string; value: number; onChange: (v: number) => void; options: number[] }) {
  return (
    <label className="text-[13px] font-bold">
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 block h-10 w-32 rounded-[10px] border border-line bg-white px-2 text-sm font-normal">
        {options.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
      </select>
    </label>
  )
}

function NumField({ label, value, onChange, step, suffix }: { label: string; value: number; onChange: (v: number) => void; step: number; suffix: string }) {
  return (
    <label className="text-[13px] font-bold">
      {label}
      <span className="mt-1 flex h-10 items-center rounded-[10px] border border-line bg-white pr-3 focus-within:border-euca">
        <input
          type="number"
          min={0}
          step={step}
          value={value}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
          className="h-full w-full min-w-0 rounded-[10px] bg-transparent px-3 text-sm font-normal outline-none num"
        />
        <span className="text-[12px] font-normal text-ink-faint">{suffix}</span>
      </span>
    </label>
  )
}
