import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import * as seed from './data/seed'
import type { Application, Job, LedgerEntry, Offer, Role, Toast } from './data/types'
import { demoNow, estimate, uid, yen } from './lib/format'

export interface State {
  role: Role
  therapistId: string
  salonId: string
  jobs: Job[]
  applications: Application[]
  offers: Offer[]
  ledger: LedgerEntry[]
  toasts: Toast[]
  /** 運営ビュー以外にいる間に発生した収益（タブにバッジ表示） */
  opsUnseen: number
  /** うち本採用紹介料 */
  opsUnseenRef: number
  /** 運営ビューを開いた時点で演出する差分 */
  opsJump: { total: number; referral: number; gmv: number }
  opsUnseenGmv: number
  /** 直近の本採用成立（運営ビューの演出用） */
  lastReferralAt?: string
}

type Action =
  | { type: 'role'; role: Role }
  | { type: 'persona'; therapistId?: string; salonId?: string }
  | { type: 'apply'; jobId: string; message?: string }
  | { type: 'post'; job: Job }
  | { type: 'decide'; appId: string; decision: 'approved' | 'declined' }
  | { type: 'complete'; appId: string; stars: number; review: string }
  | { type: 'offer'; offer: Omit<Offer, 'id' | 'status' | 'sentAt'> }
  | { type: 'respond'; offerId: string; accept: boolean }
  | { type: 'toast-dismiss'; id: string }
  | { type: 'reset' }

const KEY = 'spotbody-demo-v1'

function initial(): State {
  return {
    role: 'therapist',
    therapistId: 't-saeki',
    salonId: 's-dtl',
    jobs: seed.jobs,
    applications: seed.applications,
    offers: seed.offers,
    ledger: seed.ledger,
    toasts: [],
    opsUnseen: 0,
    opsUnseenRef: 0,
    opsUnseenGmv: 0,
    opsJump: { total: 0, referral: 0, gmv: 0 },
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initial(), ...JSON.parse(raw), toasts: [], opsJump: { total: 0, referral: 0, gmv: 0 } }
  } catch {
    /* 破損時は初期値 */
  }
  return initial()
}

const salonName = (id: string) => seed.salons.find((s) => s.id === id)?.name ?? ''
const tName = (id: string) => seed.therapists.find((t) => t.id === id)?.name ?? ''

function log(s: State, entry: Omit<LedgerEntry, 'id' | 'at'>): LedgerEntry[] {
  return [{ ...entry, id: uid('l'), at: demoNow() }, ...s.ledger]
}

function toast(s: State, t: Omit<Toast, 'id'>): Toast[] {
  return [...s.toasts, { ...t, id: uid('t') }].slice(-4)
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'role':
      if (a.role === 'ops')
        return {
          ...s,
          role: a.role,
          opsJump: { total: s.opsUnseen, referral: s.opsUnseenRef, gmv: s.opsUnseenGmv },
          opsUnseen: 0,
          opsUnseenRef: 0,
          opsUnseenGmv: 0,
        }
      return { ...s, role: a.role, opsJump: { total: 0, referral: 0, gmv: 0 } }
    case 'persona':
      return { ...s, therapistId: a.therapistId ?? s.therapistId, salonId: a.salonId ?? s.salonId }
    case 'apply': {
      const job = s.jobs.find((j) => j.id === a.jobId)
      if (!job || s.applications.some((x) => x.jobId === a.jobId && x.therapistId === s.therapistId)) return s
      const app: Application = {
        id: uid('a'),
        jobId: a.jobId,
        therapistId: s.therapistId,
        status: 'applied',
        appliedAt: demoNow(),
        message: a.message,
      }
      return {
        ...s,
        applications: [app, ...s.applications],
        ledger: log(s, { kind: 'apply', text: `${tName(s.therapistId)} さんが ${salonName(job.salonId)} に応募` }),
        toasts: toast(s, { tone: 'info', title: '応募しました', body: `${salonName(job.salonId)} からの返答をお待ちください。サロンビューで承認できます。` }),
      }
    }
    case 'post':
      return {
        ...s,
        jobs: [a.job, ...s.jobs],
        ledger: log(s, { kind: 'post', text: `${salonName(a.job.salonId)} が「${a.job.title}」を公開` }),
        toasts: toast(s, { tone: 'success', title: '募集を公開しました', body: 'セラピストビューの案件一覧に表示されています。' }),
      }
    case 'decide': {
      const app = s.applications.find((x) => x.id === a.appId)
      if (!app) return s
      const job = s.jobs.find((j) => j.id === app.jobId)!
      const applications = s.applications.map((x) => (x.id === a.appId ? { ...x, status: a.decision } : x))
      const approvedCount = applications.filter((x) => x.jobId === job.id && (x.status === 'approved' || x.status === 'completed')).length
      const jobs = s.jobs.map((j) => (j.id === job.id && approvedCount >= j.headcount ? { ...j, status: 'filled' as const } : j))
      const approved = a.decision === 'approved'
      return {
        ...s,
        applications,
        jobs,
        ledger: log(s, {
          kind: approved ? 'match' : 'decline',
          text: approved
            ? `${salonName(job.salonId)} × ${tName(app.therapistId)} さんのマッチングが成立`
            : `${salonName(job.salonId)} が ${tName(app.therapistId)} さんの応募を見送り`,
        }),
        toasts: toast(s, approved
          ? { tone: 'success', title: 'マッチングが成立しました', body: `${tName(app.therapistId)} さんに勤務確定の通知を送りました。` }
          : { tone: 'info', title: '応募を見送りました', body: `${tName(app.therapistId)} さんには丁寧な定型文でお知らせします。` }),
      }
    }
    case 'complete': {
      const app = s.applications.find((x) => x.id === a.appId)
      if (!app || app.status !== 'approved') return s
      const job = s.jobs.find((j) => j.id === app.jobId)!
      const reward = estimate(job)
      const fee = Math.round(reward * seed.TAKE_RATE)
      return {
        ...s,
        applications: s.applications.map((x) =>
          x.id === a.appId ? { ...x, status: 'completed', reward, completedAt: demoNow(), stars: a.stars, review: a.review } : x,
        ),
        ledger: log(s, {
          kind: 'complete',
          text: `${salonName(job.salonId)} で ${tName(app.therapistId)} さんの勤務が完了`,
          gmv: reward,
          revenue: fee,
        }),
        opsUnseen: s.role === 'ops' ? 0 : s.opsUnseen + fee,
        opsUnseenGmv: s.role === 'ops' ? 0 : s.opsUnseenGmv + reward,
        toasts: toast(s, { tone: 'money', title: `勤務完了　報酬 ${yen(reward)} を確定`, body: `手数料 ${yen(fee)}（25%）が運営収益に計上されました。レギュラーオファーを送れるようになりました。` }),
      }
    }
    case 'offer': {
      const offer: Offer = { ...a.offer, id: uid('o'), status: 'sent', sentAt: demoNow() }
      return {
        ...s,
        offers: [offer, ...s.offers],
        ledger: log(s, { kind: 'offer', text: `${salonName(offer.salonId)} が ${tName(offer.therapistId)} さんに${offer.contract}のオファーを送信` }),
        toasts: toast(s, { tone: 'info', title: 'レギュラーオファーを送信しました', body: `${tName(offer.therapistId)} さんが承諾すると本採用が成立します。` }),
      }
    }
    case 'respond': {
      const offer = s.offers.find((o) => o.id === a.offerId)
      if (!offer || offer.status !== 'sent') return s
      const offers = s.offers.map((o) =>
        o.id === a.offerId ? { ...o, status: a.accept ? ('accepted' as const) : ('declined' as const), decidedAt: demoNow() } : o,
      )
      if (!a.accept) {
        return {
          ...s,
          offers,
          ledger: log(s, { kind: 'decline', text: `${tName(offer.therapistId)} さんが ${salonName(offer.salonId)} のオファーを辞退` }),
          toasts: toast(s, { tone: 'info', title: 'オファーを辞退しました' }),
        }
      }
      return {
        ...s,
        offers,
        ledger: log(s, {
          kind: 'referral',
          text: `${salonName(offer.salonId)} × ${tName(offer.therapistId)} さんの本採用が成立（${offer.contract}）`,
          gmv: 0,
          revenue: seed.REFERRAL_FEE,
        }),
        lastReferralAt: demoNow(),
        opsUnseen: s.role === 'ops' ? 0 : s.opsUnseen + seed.REFERRAL_FEE,
        opsUnseenRef: s.role === 'ops' ? 0 : s.opsUnseenRef + seed.REFERRAL_FEE,
        toasts: toast(s, { tone: 'money', title: `本採用が成立　紹介料 ${yen(seed.REFERRAL_FEE)}`, body: '運営ダッシュボードの収益に計上されました。' }),
      }
    }
    case 'toast-dismiss':
      return { ...s, toasts: s.toasts.filter((t) => t.id !== a.id) }
    case 'reset':
      return { ...initial(), role: s.role }
  }
}

const Ctx = createContext<{ state: State; dispatch: React.Dispatch<Action> } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => {
    const { toasts: _t, ...rest } = state
    void _t
    localStorage.setItem(KEY, JSON.stringify(rest))
  }, [state])
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('StoreProvider missing')
  return v
}

export const getSalon = (id: string) => seed.salons.find((s) => s.id === id)!
export const getTherapist = (id: string) => seed.therapists.find((t) => t.id === id)!

/** セラピストの実績（ベース値＋プラットフォーム上の完了分） */
export function therapistStats(state: State, therapistId: string) {
  const t = getTherapist(therapistId)
  const done = state.applications.filter((a) => a.therapistId === therapistId && a.status === 'completed')
  const live = done.reduce((sum, a) => sum + (a.reward ?? 0), 0)
  const stars = done.filter((a) => a.stars)
  return {
    completed: t.baseCompleted + done.length,
    earnings: t.baseEarnings + live,
    done,
    rating: stars.length
      ? Math.round(((t.rating * t.reviewCount + stars.reduce((s, a) => s + (a.stars ?? 0), 0)) / (t.reviewCount + stars.length)) * 10) / 10
      : t.rating,
  }
}

export function kpis(state: State) {
  const b = seed.baselineMonth
  const monthStart = '2026-12-01'
  const liveApps = state.applications.filter((a) => a.appliedAt >= monthStart)
  const liveMatched = liveApps.filter((a) => a.status === 'approved' || a.status === 'completed')
  const liveDone = state.applications.filter((a) => a.status === 'completed' && (a.completedAt ?? '') >= monthStart)
  const livePosted = state.jobs.filter((j) => j.postedAt >= monthStart && j.status !== 'closed')
  const daily = seed.baselineDaily.map((d) => ({
    date: d.date,
    base: d.gmv,
    live: state.applications
      .filter((a) => a.status === 'completed' && a.completedAt?.slice(0, 10) === d.date)
      .reduce((s, a) => s + (a.reward ?? 0), 0),
  }))
  const gmv = daily.filter((d) => d.date >= monthStart).reduce((s, d) => s + d.base + d.live, 0)
  const referrals = b.referrals + state.offers.filter((o) => o.status === 'accepted').length
  const applications = b.applications + liveApps.length
  const matched = b.matched + liveMatched.length
  const spotRevenue = Math.round(gmv * seed.TAKE_RATE)
  const referralRevenue = referrals * seed.REFERRAL_FEE
  return {
    gmv,
    daily,
    applications,
    matched,
    matchRate: matched / applications,
    posted: b.posted + livePosted.length,
    completed: b.completed + liveDone.length,
    referrals,
    offersOpen: state.offers.filter((o) => o.status === 'sent').length,
    spotRevenue,
    referralRevenue,
    revenue: spotRevenue + referralRevenue,
  }
}
