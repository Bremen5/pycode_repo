import { useMemo, useState } from 'react'
import { BedDouble, Check, Clock, Handshake, MapPin, ShieldCheck, SlidersHorizontal, Sparkles, Train } from 'lucide-react'
import { TODAY } from '../data/seed'
import type { AppStatus, AreaKey, Condition, Job, Technique, Therapist } from '../data/types'
import {
  AREA_LABEL,
  AREA_ORDER,
  COND_LABEL,
  COND_ORDER,
  dateLabel,
  estimate,
  isNight,
  isWeekend,
  PRESSURE_LABEL,
  RANK_VALUE,
  REASON_LABEL,
  TECH_LABEL,
  TECH_ORDER,
  timeAgo,
  timeRange,
  yen,
} from '../lib/format'
import { getSalon, getTherapist, therapistStats, useStore, type State } from '../store'
import {
  Avatar,
  Button,
  Certified,
  Chip,
  DayBand,
  Empty,
  Modal,
  Panel,
  PressureMeter,
  RankMark,
  SectionTitle,
  Stars,
  Tag,
  useCountUp,
} from '../components/ui'

type Tab = 'search' | 'schedule' | 'mypage'
type Timing = 'today' | 'weekend' | 'night'

export function TherapistView() {
  const { state } = useStore()
  const me = getTherapist(state.therapistId)
  const [tab, setTab] = useState<Tab>('search')
  const mine = state.applications.filter((a) => a.therapistId === me.id && a.status !== 'completed')
  const pendingOffers = state.offers.filter((o) => o.therapistId === me.id && o.status === 'sent')
  const stats = therapistStats(state, me.id)
  const next = mine
    .filter((a) => a.status === 'approved')
    .map((a) => state.jobs.find((j) => j.id === a.jobId)!)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]
  const openNearby = state.jobs.filter((j) => j.status === 'open' && j.date >= TODAY).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-4">
          <Avatar t={me} size={56} />
          <div>
            <p className="text-sm text-ink-soft">おつかれさまです、{me.name}さん</p>
            <h1 className="mt-0.5 font-display text-[26px] font-bold leading-snug tracking-wide sm:text-[30px]">
              あなたの手技を待つ店舗が、今週{openNearby}件あります
            </h1>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm sm:flex">
          <div>
            <dt className="text-ink-faint">次の勤務</dt>
            <dd className="font-medium">{next ? `${dateLabel(next.date)} ${timeRange(next)}` : '予定なし'}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">累計報酬</dt>
            <dd className="font-medium num">{yen(stats.earnings)}</dd>
          </div>
        </dl>
      </div>

      {pendingOffers.length > 0 && <OfferBanner onOpen={() => setTab('mypage')} count={pendingOffers.length} salonId={pendingOffers[0].salonId} />}

      <div role="tablist" aria-label="セラピストメニュー" className="flex gap-6 border-b border-line">
        {(
          [
            ['search', '案件をさがす', null],
            ['schedule', '応募・予定', mine.length],
            ['mypage', 'マイページ', pendingOffers.length || null],
          ] as const
        ).map(([k, label, n]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`-mb-px flex items-center gap-2 border-b-2 pb-2.5 text-[15px] transition-colors ${
              tab === k ? 'border-ink font-bold text-ink' : 'border-transparent text-ink-soft hover:text-ink'
            }`}
          >
            {label}
            {n ? (
              <span className={`rounded-full px-1.5 text-[11px] font-bold num ${k === 'mypage' ? 'bg-plum text-white' : 'bg-line-soft text-ink-soft'}`}>{n}</span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === 'search' && <SearchTab me={me} />}
      {tab === 'schedule' && <ScheduleTab me={me} />}
      {tab === 'mypage' && <MyPage me={me} />}
    </div>
  )
}

function OfferBanner({ count, salonId, onOpen }: { count: number; salonId: string; onOpen: () => void }) {
  return (
    <div className="anim-rise anim-glow flex flex-col gap-3 rounded-2xl bg-plum px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <Handshake size={22} className="shrink-0 text-[#E9DDFF]" aria-hidden />
        <p className="text-[15px]">
          <span className="font-bold">{getSalon(salonId).name}</span> からレギュラー契約のオファーが届いています
          {count > 1 && `（ほか${count - 1}件）`}
        </p>
      </div>
      <Button variant="quiet" size="sm" onClick={onOpen} className="!border-white/30 !bg-white !text-plum-ink">
        オファーを確認する
      </Button>
    </div>
  )
}

/* ───────────── 案件検索 ───────────── */

function eligibility(job: Job, me: Therapist) {
  if (job.genderPolicy === 'female_only' && me.gender === 'male') {
    return { ok: false, reason: '女性のお客様専用サロンのため、女性セラピストのみの募集です。' }
  }
  if (job.requiredRank) {
    const best = Math.max(0, ...job.techniques.map((t) => RANK_VALUE[me.skills.find((s) => s.tech === t && s.certified)?.rank ?? 'B'] ?? 0))
    const certified = me.skills.some((s) => job.techniques.includes(s.tech) && s.certified)
    if (!certified || best < RANK_VALUE[job.requiredRank]) {
      return { ok: false, reason: `${TECH_LABEL[job.techniques[0]]}で実技審査${job.requiredRank}以上の認定が必要です。` }
    }
  }
  return { ok: true, reason: '' }
}

function fit(job: Job, me: Therapist) {
  return job.techniques
    .map((t) => me.skills.find((s) => s.tech === t))
    .filter((s): s is NonNullable<typeof s> => !!s && s.rank !== 'B')
}

function SearchTab({ me }: { me: Therapist }) {
  const { state } = useStore()
  const [areas, setAreas] = useState<Set<AreaKey>>(new Set())
  const [timing, setTiming] = useState<Set<Timing>>(new Set())
  const [techs, setTechs] = useState<Set<Technique>>(new Set())
  const [conds, setConds] = useState<Set<Condition>>(new Set())
  const [onlyEligible, setOnlyEligible] = useState(false)
  const [sort, setSort] = useState<'new' | 'pay' | 'soon'>('soon')
  const [openId, setOpenId] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)

  const toggle = <T,>(set: Set<T>, setter: (s: Set<T>) => void, v: T) => {
    const n = new Set(set)
    if (n.has(v)) n.delete(v)
    else n.add(v)
    setter(n)
  }

  const results = useMemo(() => {
    const list = state.jobs.filter((j) => {
      if (j.status === 'closed' || j.date < TODAY) return false
      const salon = getSalon(j.salonId)
      if (areas.size && !areas.has(salon.area)) return false
      if (timing.size) {
        const hit =
          (timing.has('today') && j.date === TODAY) ||
          (timing.has('weekend') && isWeekend(j.date)) ||
          (timing.has('night') && isNight(j))
        if (!hit) return false
      }
      if (techs.size && !j.techniques.some((t) => techs.has(t))) return false
      for (const c of conds) if (!j.conditions.includes(c)) return false
      if (onlyEligible && !eligibility(j, me).ok) return false
      return true
    })
    return list.sort((a, b) => {
      if (sort === 'pay') return estimate(b) - estimate(a)
      if (sort === 'new') return b.postedAt.localeCompare(a.postedAt)
      return (a.date + String(a.start).padStart(2, '0')).localeCompare(b.date + String(b.start).padStart(2, '0'))
    })
  }, [state.jobs, areas, timing, techs, conds, onlyEligible, sort, me])

  const activeCount = areas.size + timing.size + techs.size + conds.size + (onlyEligible ? 1 : 0)
  const clear = () => {
    setAreas(new Set())
    setTiming(new Set())
    setTechs(new Set())
    setConds(new Set())
    setOnlyEligible(false)
  }

  const filters = (
    <div className="space-y-5">
      <FilterGroup label="エリア・沿線">
        {AREA_ORDER.map((a) => (
          <Chip key={a} active={areas.has(a)} onClick={() => toggle(areas, setAreas, a)}>
            {AREA_LABEL[a]}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="日時">
        <Chip active={timing.has('today')} onClick={() => toggle(timing, setTiming, 'today')}>当日</Chip>
        <Chip active={timing.has('weekend')} onClick={() => toggle(timing, setTiming, 'weekend')}>週末</Chip>
        <Chip active={timing.has('night')} onClick={() => toggle(timing, setTiming, 'night')}>ナイト（20時〜）</Chip>
      </FilterGroup>
      <FilterGroup label="手技">
        {TECH_ORDER.map((t) => (
          <Chip key={t} active={techs.has(t)} onClick={() => toggle(techs, setTechs, t)}>
            {TECH_LABEL[t]}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="条件">
        {COND_ORDER.map((c) => (
          <Chip key={c} active={conds.has(c)} onClick={() => toggle(conds, setConds, c)}>
            {COND_LABEL[c]}
          </Chip>
        ))}
      </FilterGroup>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
        <input type="checkbox" checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)} className="h-4 w-4 accent-[#0E6B57]" />
        自分が応募できる案件だけ表示
      </label>
      {activeCount > 0 && (
        <button onClick={clear} className="text-sm text-euca underline underline-offset-4">
          条件をすべて解除
        </button>
      )}
    </div>
  )

  const open = openId ? state.jobs.find((j) => j.id === openId) : null

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-24">{filters}</div>
      </aside>

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft" aria-live="polite">
            <span className="font-display text-[22px] font-bold text-ink num">{results.length}</span> 件の案件
          </p>
          <div className="flex items-center gap-2">
            <Button variant="quiet" size="sm" className="lg:hidden" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
              <SlidersHorizontal size={14} /> 絞り込み{activeCount ? `（${activeCount}）` : ''}
            </Button>
            <label className="sr-only" htmlFor="sort">並び替え</label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="h-8 rounded-[10px] border border-line bg-surface px-2 text-[13px]"
            >
              <option value="soon">勤務日が近い順</option>
              <option value="pay">報酬見込みが高い順</option>
              <option value="new">新着順</option>
            </select>
          </div>
        </div>

        {showFilters && <div className="anim-rise mb-5 rounded-2xl border border-line-soft bg-surface p-4 lg:hidden">{filters}</div>}

        {results.length === 0 ? (
          <Empty
            title="条件に合う案件がありません"
            body="手技や日時の条件を減らすと、近いエリアの案件が表示されます。"
            action={<Button variant="quiet" size="sm" onClick={clear}>条件をすべて解除</Button>}
          />
        ) : (
          <ul className="space-y-3">
            {results.map((j) => (
              <JobRow key={j.id} job={j} me={me} state={state} onOpen={() => setOpenId(j.id)} />
            ))}
          </ul>
        )}
      </div>

      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? getSalon(open.salonId).name : ''} wide>
        {open && <JobDetail job={open} me={me} />}
      </Modal>
    </div>
  )
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-bold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  )
}

const STATUS_TEXT: Record<AppStatus, string> = {
  applied: '応募中　サロンの確認待ち',
  approved: '勤務確定',
  declined: '今回は見送り',
  completed: '勤務完了',
}

function JobRow({ job, me, state, onOpen }: { job: Job; me: Therapist; state: State; onOpen: () => void }) {
  const salon = getSalon(job.salonId)
  const mine = state.applications.find((a) => a.jobId === job.id && a.therapistId === me.id)
  const el = eligibility(job, me)
  const f = fit(job, me)
  const d = new Date(job.date + 'T00:00:00')
  const isNew = job.postedAt.slice(0, 10) === TODAY
  return (
    <li>
      <button
        onClick={onOpen}
        className="group grid w-full grid-cols-[64px_1fr] gap-4 rounded-2xl border border-line-soft bg-surface p-4 text-left transition-colors hover:border-line sm:grid-cols-[72px_1fr_170px] sm:p-5"
      >
        <div className={`flex flex-col items-center justify-center self-start rounded-xl py-2 sm:self-stretch ${job.date === TODAY ? 'bg-ink text-white' : 'bg-mineral text-ink'}`}>
          <span className="text-[11px] opacity-70">{d.getMonth() + 1}月</span>
          <span className="font-display text-[26px] font-bold leading-none num">{d.getDate()}</span>
          <span className="mt-0.5 text-[11px] opacity-70">{job.date === TODAY ? '今日' : '日月火水木金土'[d.getDay()]}</span>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-soft">
            <span className="font-medium text-ink">{salon.name}</span>
            <span className="inline-flex items-center gap-0.5"><Train size={12} aria-hidden />{salon.station}</span>
            <Tag tone={job.reason === 'trial' ? 'plum' : job.reason === 'absence' ? 'rose' : 'amber'}>{REASON_LABEL[job.reason]}</Tag>
            {isNew && <Tag tone="euca">新着</Tag>}
          </div>
          <h3 className="mt-1 text-[16px] font-bold leading-snug group-hover:underline group-hover:underline-offset-4">{job.title}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {job.techniques.map((t) => (
              <Tag key={t} tone={f.some((s) => s.tech === t) ? 'euca' : 'neutral'}>
                {f.some((s) => s.tech === t) && <Check size={12} aria-hidden />}
                {TECH_LABEL[t]}
              </Tag>
            ))}
            {job.conditions.filter((c) => c !== 'transport').slice(0, 3).map((c) => (
              <span key={c} className="rounded-md border border-line px-2 py-0.5 text-[12px] text-ink-soft">{COND_LABEL[c]}</span>
            ))}
            {job.genderPolicy === 'female_only' && <span className="rounded-md border border-rose/30 px-2 py-0.5 text-[12px] text-rose">女性セラピスト限定</span>}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="w-[112px] shrink-0 text-[13px] text-ink num">{timeRange(job)}</span>
            <div className="max-w-[340px] flex-1"><DayBand start={job.start} end={job.end} compact /></div>
          </div>
        </div>

        <div className="col-span-2 flex items-end justify-between gap-3 border-t border-line-soft pt-3 sm:col-span-1 sm:flex-col sm:items-end sm:justify-between sm:border-0 sm:pt-0">
          <div className="sm:text-right">
            <p className="text-[12px] text-ink-faint">報酬見込み</p>
            <p className="font-display text-[24px] font-bold leading-tight text-amber-ink num">{yen(estimate(job))}</p>
            <p className="text-[12px] text-ink-soft num">60分 {yen(job.pay.perUnit)}{job.pay.minGuarantee ? `・最低保証 ${yen(job.pay.minGuarantee)}` : ''}</p>
          </div>
          {mine ? (
            <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${mine.status === 'approved' ? 'bg-euca text-white' : mine.status === 'declined' ? 'bg-line-soft text-ink-faint' : 'bg-euca-tint text-euca'}`}>
              {STATUS_TEXT[mine.status]}
            </span>
          ) : !el.ok ? (
            <span className="text-[12px] text-ink-faint">応募条件外</span>
          ) : job.status === 'filled' ? (
            <span className="text-[12px] text-ink-faint">募集枠が埋まりました</span>
          ) : (
            <span className="text-[12px] text-ink-soft">{timeAgo(job.postedAt)}に公開</span>
          )}
        </div>
      </button>
    </li>
  )
}

function JobDetail({ job, me }: { job: Job; me: Therapist }) {
  const { state, dispatch } = useStore()
  const salon = getSalon(job.salonId)
  const mine = state.applications.find((a) => a.jobId === job.id && a.therapistId === me.id)
  const el = eligibility(job, me)
  const f = fit(job, me)
  const [msg, setMsg] = useState('')
  const applicants = state.applications.filter((a) => a.jobId === job.id && a.status !== 'declined').length
  const base = job.pay.perUnit * job.pay.expectedUnits

  return (
    <div>
      <div className="grain rounded-t-2xl bg-ink px-6 pb-6 pt-7 text-white sm:px-8">
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-white/70">
          <span className="font-medium text-white">{salon.name}</span>
          <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden />{salon.access}</span>
        </div>
        <h2 className="mt-2 pr-8 font-display text-[24px] font-bold leading-snug">{job.title}</h2>
        <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
          <div>
            <p className="text-[12px] text-white/60">勤務日時</p>
            <p className="text-[17px] font-medium num">{dateLabel(job.date)}　{timeRange(job)}</p>
          </div>
          <div>
            <p className="text-[12px] text-white/60">報酬見込み</p>
            <p className="font-display text-[28px] font-bold leading-none text-[#F0CE8F] num">{yen(estimate(job))}</p>
          </div>
          <div className="min-w-[220px] flex-1">
            <div className="[&_.bg-line-soft]:bg-white/15 [&_.bg-surface]:bg-ink [&_.text-ink-faint]:text-white/50">
              <DayBand start={job.start} end={job.end} tone="amber" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-x-8 gap-y-6 px-6 py-6 sm:grid-cols-[1fr_250px] sm:px-8">
        <div className="space-y-6">
          {job.note && <p className="rounded-xl bg-mineral px-4 py-3 text-sm leading-relaxed text-ink">{job.note}</p>}

          <DetailBlock title="施術方針">{job.policy}</DetailBlock>
          <div>
            <h3 className="mb-2 text-[13px] font-bold text-ink">求める圧</h3>
            <PressureMeter value={job.pressure} label={PRESSURE_LABEL[job.pressure]} />
          </div>
          <DetailBlock title="客層">{job.clientele}</DetailBlock>
          <DetailBlock title="接客スタイル">{job.serviceStyle}</DetailBlock>
          <div>
            <h3 className="mb-2 text-[13px] font-bold text-ink">用意されている設備・商材</h3>
            <ul className="grid gap-x-4 gap-y-1.5 text-sm text-ink-soft sm:grid-cols-2">
              {job.amenities.map((a) => (
                <li key={a} className="flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0 text-euca" aria-hidden />{a}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-[13px] font-bold text-ink">店舗について</h3>
            <p className="text-sm leading-relaxed text-ink-soft">{salon.concept}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-soft">
              <span className="inline-flex items-center gap-1"><BedDouble size={14} aria-hidden />{salon.roomStyle}</span>
              <span className="inline-flex items-center gap-1"><Stars value={salon.rating} size={12} /> {salon.rating}</span>
              <span>{salon.since}</span>
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="rounded-xl border border-line-soft p-4">
            <h3 className="text-[13px] font-bold">報酬の内訳</h3>
            <dl className="mt-2 space-y-1.5 text-sm num">
              <Row k={`歩合 60分あたり`} v={yen(job.pay.perUnit)} />
              <Row k={`想定施術 ${job.pay.expectedUnits}本`} v={yen(base)} />
              {job.pay.minGuarantee && <Row k="最低保証" v={yen(job.pay.minGuarantee)} />}
              {job.pay.bonusNote && <p className="pt-1 text-[12px] text-ink-soft">{job.pay.bonusNote}</p>}
            </dl>
            <p className="mt-2 border-t border-line-soft pt-2 text-[12px] leading-relaxed text-ink-faint">
              予約が想定より少なくても、最低保証額は必ずお支払いします。報酬は勤務完了の翌日に確定します。
            </p>
          </div>

          <div className="rounded-xl border border-line-soft p-4">
            <h3 className="text-[13px] font-bold">あなたとの適合</h3>
            {f.length ? (
              <ul className="mt-2 space-y-2">
                {f.map((s) => (
                  <li key={s.tech} className="flex items-center gap-2 text-sm">
                    <RankMark rank={s.rank} size="sm" />
                    <span>{TECH_LABEL[s.tech]}</span>
                    {s.certified && <ShieldCheck size={14} className="text-euca" aria-label="実技審査済" />}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">この案件の手技はまだ認定がありません。応募は可能です。</p>
            )}
            <p className="mt-3 text-[12px] text-ink-faint">
              {job.genderPolicy === 'female_only' ? '女性セラピスト限定' : job.genderPolicy === 'male_welcome' ? '男性セラピスト歓迎' : '性別不問'}
              {job.requiredRank && `・実技審査${job.requiredRank}以上`}
            </p>
          </div>

          {mine ? (
            <StatusTrack status={mine.status} />
          ) : el.ok && job.status === 'open' ? (
            <div className="space-y-2">
              <label htmlFor="msg" className="text-[13px] font-bold">ひとことメッセージ（任意）</label>
              <textarea
                id="msg"
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                rows={3}
                placeholder="得意な手技や当日の到着時刻など"
                className="w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm outline-none focus:border-euca"
              />
              <Button size="lg" className="w-full" onClick={() => dispatch({ type: 'apply', jobId: job.id, message: msg || undefined })}>
                この案件に応募する
              </Button>
              <p className="text-center text-[12px] text-ink-faint">現在 {applicants}名が応募中・募集 {job.headcount}名</p>
            </div>
          ) : (
            <p className="rounded-xl bg-mineral px-4 py-3 text-sm text-ink-soft">{el.ok ? 'この案件の募集枠は埋まりました。' : el.reason}</p>
          )}
        </aside>
      </div>
    </div>
  )
}

function DetailBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-1.5 text-[13px] font-bold text-ink">{title}</h3>
      <p className="max-w-[62ch] text-sm leading-[1.85] text-ink-soft">{children}</p>
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-soft">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  )
}

const STEPS = ['応募', 'マッチング成立', '勤務', '報酬確定・評価'] as const
function StatusTrack({ status }: { status: AppStatus }) {
  const idx = status === 'applied' ? 0 : status === 'approved' ? 1 : status === 'completed' ? 3 : 0
  return (
    <div className="rounded-xl bg-mineral p-4">
      <p className="text-[13px] font-bold">{status === 'declined' ? '今回は見送りとなりました' : '応募状況'}</p>
      {status === 'declined' ? (
        <p className="mt-1 text-sm text-ink-soft">似た条件の案件が公開されたらお知らせします。</p>
      ) : (
        <ol className="mt-3 space-y-2.5">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2.5 text-sm">
              <span
                className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${
                  i < idx || (i === idx && status === 'completed') ? 'bg-euca text-white' : i === idx ? 'border-2 border-euca bg-surface text-euca' : 'border border-line bg-surface text-ink-faint'
                }`}
              >
                {i < idx || status === 'completed' ? <Check size={12} /> : i + 1}
              </span>
              <span className={i <= idx ? 'text-ink' : 'text-ink-faint'}>{s}</span>
              {i === idx && status === 'applied' && <span className="text-[12px] text-ink-faint">サロンが確認中</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/* ───────────── 応募・予定 ───────────── */

function ScheduleTab({ me }: { me: Therapist }) {
  const { state } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const list = state.applications
    .filter((a) => a.therapistId === me.id && a.status !== 'completed')
    .map((a) => ({ a, job: state.jobs.find((j) => j.id === a.jobId)! }))
    .sort((x, y) => (x.job.date + x.job.start).localeCompare(y.job.date + y.job.start))
  const open = openId ? state.jobs.find((j) => j.id === openId) : null

  if (!list.length)
    return <Empty title="まだ応募している案件はありません" body="「案件をさがす」から、得意な手技に合う店舗を探してみましょう。" />

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {list.map(({ a, job }) => {
        const salon = getSalon(job.salonId)
        return (
          <Panel key={a.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] text-ink-soft">{salon.name}</p>
                <h3 className="mt-0.5 font-bold leading-snug">{job.title}</h3>
                <p className="mt-1 inline-flex items-center gap-1 text-sm text-ink num"><Clock size={14} aria-hidden />{dateLabel(job.date)}　{timeRange(job)}</p>
              </div>
              <p className="font-display text-[20px] font-bold text-amber-ink num">{yen(estimate(job))}</p>
            </div>
            <div className="mt-4"><StatusTrack status={a.status} /></div>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setOpenId(job.id)}>案件の詳細を見る</Button>
          </Panel>
        )
      })}
      <Modal open={!!open} onClose={() => setOpenId(null)} title="案件詳細" wide>
        {open && <JobDetail job={open} me={me} />}
      </Modal>
    </div>
  )
}

/* ───────────── マイページ ───────────── */

function MyPage({ me }: { me: Therapist }) {
  const { state, dispatch } = useStore()
  const stats = therapistStats(state, me.id)
  const earnings = useCountUp(stats.earnings)
  const offers = state.offers.filter((o) => o.therapistId === me.id)
  const history = [...stats.done].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))

  return (
    <div className="space-y-8">
      {offers.length > 0 && (
        <section>
          <SectionTitle>届いているオファー</SectionTitle>
          <div className="grid gap-4 md:grid-cols-2">
            {offers.map((o) => {
              const salon = getSalon(o.salonId)
              return (
                <div key={o.id} className={`rounded-2xl border p-5 ${o.status === 'sent' ? 'anim-rise border-plum/40 bg-plum-tint' : 'border-line-soft bg-surface'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] text-plum-ink">{o.contract}・週{o.daysPerWeek}日</p>
                      <h3 className="mt-0.5 font-display text-[20px] font-bold">{salon.name}</h3>
                    </div>
                    {o.status !== 'sent' && <Tag tone={o.status === 'accepted' ? 'plum' : 'neutral'}>{o.status === 'accepted' ? '承諾済み' : '辞退済み'}</Tag>}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink">{o.message}</p>
                  <p className="mt-2 rounded-lg bg-surface/70 px-3 py-2 text-sm text-ink-soft">{o.terms}</p>
                  {o.status === 'sent' && (
                    <div className="mt-4 flex gap-2">
                      <Button variant="plum" onClick={() => dispatch({ type: 'respond', offerId: o.id, accept: true })}>
                        <Handshake size={16} /> オファーを承諾する
                      </Button>
                      <Button variant="ghost" onClick={() => dispatch({ type: 'respond', offerId: o.id, accept: false })}>辞退する</Button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Panel className="p-6">
          <div className="flex items-center gap-4">
            <Avatar t={me} size={64} />
            <div>
              <h2 className="font-display text-[24px] font-bold">{me.name}</h2>
              <p className="text-[13px] text-ink-soft">
                {me.gender === 'female' ? '女性' : '男性'}・{me.age}歳・セラピスト歴{me.years}年・{me.home}
              </p>
            </div>
          </div>
          <p className="mt-4 font-medium">{me.headline}</p>
          <p className="mt-1.5 text-sm leading-[1.85] text-ink-soft">{me.bio}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {me.preferences.map((p) => <Tag key={p}>{p}</Tag>)}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line-soft">
            <Metric label="店舗からの評価" value={stats.rating.toFixed(1)} sub={<Stars value={stats.rating} size={11} />} />
            <Metric label="リピート率" value={`${me.repeatRate}%`} sub="指名・再依頼" />
            <Metric label="稼働数" value={`${stats.completed}回`} sub="累計" />
            <Metric label="累計報酬" value={yen(earnings)} sub="SpotBody経由" money />
          </dl>
        </Panel>

        <Panel className="p-6">
          <SectionTitle aside={<span className="text-[12px] text-ink-faint">認定は実技審査会（月2回・船橋/日本橋）で更新</span>}>施術スキル認定</SectionTitle>
          <ul className="divide-y divide-line-soft">
            {TECH_ORDER.map((t) => {
              const s = me.skills.find((x) => x.tech === t)
              return (
                <li key={t} className="flex items-center gap-4 py-3">
                  {s ? <RankMark rank={s.rank} /> : <span className="grid h-8 w-8 place-items-center rounded-md border border-dashed border-line text-[12px] text-ink-faint">—</span>}
                  <div className="flex-1">
                    <p className={`font-medium ${s ? 'text-ink' : 'text-ink-faint'}`}>{TECH_LABEL[t]}</p>
                    {s?.certified ? <Certified date={s.certifiedAt} /> : <p className="text-[12px] text-ink-faint">{s ? '自己申告・審査待ち' : '未登録'}</p>}
                  </div>
                  {!s?.certified && (
                    <button className="text-[13px] text-euca underline underline-offset-4" onClick={() => alert('デモ：実技審査会の予約画面に進みます')}>
                      審査を予約
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-ink-faint">
            <Sparkles size={13} className="mt-0.5 shrink-0" aria-hidden />
            S：指導できる水準／A：単独で指名を取れる水準／B：基本手順を習得。ランクは店舗の募集条件と自動で照合されます。
          </p>
        </Panel>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>店舗からのレビュー</SectionTitle>
          {history.filter((a) => a.review).length === 0 ? (
            <Empty title="まだレビューはありません" body="勤務完了後、店舗から評価とコメントが届きます。" />
          ) : (
            <ul className="space-y-3">
              {history.filter((a) => a.review).map((a) => {
                const job = state.jobs.find((j) => j.id === a.jobId)!
                return (
                  <li key={a.id} className="rounded-2xl border border-line-soft bg-surface p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{getSalon(job.salonId).name}</span>
                      <Stars value={a.stars ?? 0} size={12} />
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">「{a.review}」</p>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div>
          <SectionTitle aside={<span className="text-sm text-ink-soft num">合計 {yen(history.reduce((s, a) => s + (a.reward ?? 0), 0))}</span>}>稼働履歴と報酬</SectionTitle>
          {history.length === 0 ? (
            <Empty title="稼働履歴はまだありません" />
          ) : (
            <ul className="overflow-hidden rounded-2xl border border-line-soft bg-surface">
              {history.map((a) => {
                const job = state.jobs.find((j) => j.id === a.jobId)!
                return (
                  <li key={a.id} className="flex items-center gap-4 border-b border-line-soft px-4 py-3 last:border-0">
                    <span className="w-14 shrink-0 text-[13px] text-ink-soft num">{dateLabel(job.date).replace(/^今日 |^明日 /, '')}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{getSalon(job.salonId).name}</p>
                      <p className="text-[12px] text-ink-faint">{job.techniques.map((t) => TECH_LABEL[t]).join('、')}・{timeRange(job)}</p>
                    </div>
                    <span className="font-medium text-amber-ink num">{yen(a.reward ?? 0)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

function Metric({ label, value, sub, money }: { label: string; value: string; sub?: React.ReactNode; money?: boolean }) {
  return (
    <div className="bg-surface px-4 py-3">
      <dt className="text-[12px] text-ink-faint">{label}</dt>
      <dd className={`mt-0.5 font-display text-[22px] font-bold leading-tight num ${money ? 'text-amber-ink' : 'text-ink'}`}>{value}</dd>
      {sub && <dd className="mt-0.5 text-[11px] text-ink-faint">{sub}</dd>}
    </div>
  )
}

