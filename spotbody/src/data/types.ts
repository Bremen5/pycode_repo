export type Technique = 'oil' | 'deep' | 'momi' | 'thai' | 'headfoot'
export type Condition = 'min_guarantee' | 'linen' | 'private' | 'trial' | 'transport' | 'male_ok'
export type AreaKey = 'funabashi' | 'chiba' | 'tokyo' | 'sobu'
export type Rank = 'S' | 'A' | 'B'
export type Gender = 'female' | 'male'
export type GenderPolicy = 'any' | 'female_only' | 'male_welcome'
export type JobReason = 'absence' | 'open_bed' | 'trial'

export interface Salon {
  id: string
  name: string
  area: AreaKey
  station: string
  access: string
  owner: string
  concept: string
  clientele: string
  beds: number
  roomStyle: string
  rating: number
  since: string
  /** 店舗の営業時間（ベッド稼働ボード用） */
  open: number
  close: number
}

export interface PayModel {
  /** 60分あたりの歩合 */
  perUnit: number
  expectedUnits: number
  minGuarantee?: number
  /** 指名・延長などの加算メモ */
  bonusNote?: string
}

export interface Job {
  id: string
  salonId: string
  title: string
  date: string // YYYY-MM-DD
  start: number // 時（24以上で翌日）
  end: number
  reason: JobReason
  techniques: Technique[]
  conditions: Condition[]
  genderPolicy: GenderPolicy
  pressure: 1 | 2 | 3 | 4 | 5
  policy: string
  clientele: string
  serviceStyle: string
  amenities: string[]
  pay: PayModel
  requiredRank?: Rank
  headcount: number
  status: 'open' | 'filled' | 'closed'
  postedAt: string
  note?: string
}

export interface SkillCert {
  tech: Technique
  rank: Rank
  certified: boolean
  certifiedAt?: string
}

export interface Therapist {
  id: string
  name: string
  kana: string
  gender: Gender
  age: number
  years: number
  home: string
  headline: string
  bio: string
  skills: SkillCert[]
  rating: number
  reviewCount: number
  repeatRate: number
  /** プラットフォーム外も含む過去稼働数（ベース値） */
  baseCompleted: number
  baseEarnings: number
  preferences: string[]
  tone: string
}

export type AppStatus = 'applied' | 'approved' | 'declined' | 'completed'

export interface Application {
  id: string
  jobId: string
  therapistId: string
  status: AppStatus
  appliedAt: string
  message?: string
  reward?: number
  completedAt?: string
  stars?: number
  review?: string
}

export type OfferStatus = 'sent' | 'accepted' | 'declined'

export interface Offer {
  id: string
  salonId: string
  therapistId: string
  status: OfferStatus
  contract: '業務委託レギュラー' | '正社員・本採用'
  daysPerWeek: number
  terms: string
  message: string
  sentAt: string
  decidedAt?: string
}

export type LedgerKind = 'post' | 'apply' | 'match' | 'complete' | 'offer' | 'referral' | 'decline'

export interface LedgerEntry {
  id: string
  at: string
  kind: LedgerKind
  text: string
  gmv?: number
  revenue?: number
}

export interface Toast {
  id: string
  tone: 'info' | 'success' | 'money'
  title: string
  body?: string
}

export type Role = 'therapist' | 'salon' | 'ops'
