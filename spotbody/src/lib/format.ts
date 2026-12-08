import type { AreaKey, Condition, Job, JobReason, Rank, Technique } from '../data/types'
import { TODAY } from '../data/seed'

export const TECH_LABEL: Record<Technique, string> = {
  oil: 'オイルリンパ',
  deep: '深部・強圧',
  momi: 'もみほぐし',
  thai: 'タイ古式',
  headfoot: 'ヘッド・フット',
}
export const TECH_ORDER: Technique[] = ['oil', 'deep', 'momi', 'thai', 'headfoot']

export const COND_LABEL: Record<Condition, string> = {
  male_ok: '男性セラピスト歓迎',
  min_guarantee: '最低保証あり',
  linen: 'オイル・リネン完備',
  private: '静音・完全個室サロン',
  trial: '本採用前提のお試し可',
  transport: '交通費支給',
}
export const COND_ORDER: Condition[] = ['male_ok', 'min_guarantee', 'linen', 'private', 'trial', 'transport']

export const AREA_LABEL: Record<AreaKey, string> = {
  funabashi: '船橋・津田沼',
  chiba: '千葉・幕張',
  tokyo: '東京駅・日本橋',
  sobu: '錦糸町・総武線',
}
export const AREA_ORDER: AreaKey[] = ['funabashi', 'chiba', 'tokyo', 'sobu']

export const REASON_LABEL: Record<JobReason, string> = {
  absence: '欠員補充',
  open_bed: '空きベッド開放',
  trial: 'お試し稼働',
}

export const PRESSURE_LABEL = ['', 'ごく軽め', '軽め', 'ふつう', 'しっかり', '強圧'] as const

export const RANK_VALUE: Record<Rank, number> = { S: 3, A: 2, B: 1 }

export const yen = (n: number) => '¥' + Math.round(n).toLocaleString('ja-JP')

export const manYen = (n: number) => {
  if (n >= 10000) {
    const v = n / 10000
    return (v >= 100 ? Math.round(v).toLocaleString('ja-JP') : v.toFixed(1).replace(/\.0$/, '')) + '万円'
  }
  return yen(n)
}

const WEEK = ['日', '月', '火', '水', '木', '金', '土']

export function dateLabel(iso: string) {
  const d = new Date(iso + 'T00:00:00')
  const m = d.getMonth() + 1
  const day = d.getDate()
  const w = WEEK[d.getDay()]
  if (iso === TODAY) return `今日 ${m}/${day}(${w})`
  if (iso === addDays(TODAY, 1)) return `明日 ${m}/${day}(${w})`
  return `${m}/${day}(${w})`
}

export function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + n)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export const hourLabel = (h: number) => (h >= 24 ? `翌${h - 24}:00` : `${h}:00`)
export const timeRange = (j: Pick<Job, 'start' | 'end'>) => `${hourLabel(j.start)}〜${hourLabel(j.end)}`

export const isWeekend = (iso: string) => {
  const w = new Date(iso + 'T00:00:00').getDay()
  return w === 0 || w === 6
}
export const isNight = (j: Pick<Job, 'start' | 'end'>) => j.end > 24 || j.start >= 20

export function estimate(job: Job) {
  const base = job.pay.perUnit * job.pay.expectedUnits
  return Math.max(base, job.pay.minGuarantee ?? 0)
}

export function timeAgo(iso: string, now = new Date(TODAY + 'T11:30:00')) {
  const t = new Date(iso)
  const diff = Math.max(0, (now.getTime() - t.getTime()) / 60000)
  if (diff < 1) return 'たった今'
  if (diff < 60) return `${Math.round(diff)}分前`
  if (diff < 60 * 24) return `${Math.round(diff / 60)}時間前`
  return `${Math.round(diff / 60 / 24)}日前`
}

export function clock(iso: string) {
  const t = new Date(iso)
  return `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`
}

/** デモ内の「現在時刻」：今日の11:30を起点に、実時間の経過分だけ進める */
const bootReal = Date.now()
export function demoNow() {
  const base = new Date(TODAY + 'T11:30:00').getTime()
  const d = new Date(base + (Date.now() - bootReal))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export const uid = (p: string) => p + '-' + Math.random().toString(36).slice(2, 8)
