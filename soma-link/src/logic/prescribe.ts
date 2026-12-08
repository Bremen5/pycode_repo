import { EXERCISES, exerciseSeconds, type Exercise } from '../data/exercises'
import { REGIONS, TEXTURES, VITAL_PROFILES } from '../data/catalog'
import type { Approach, ScanEntry, Vitals, VitalsMode } from '../data/types'
import { BASELINE } from './analytics'

export interface Plan {
  exercises: Exercise[]
  seconds: number
  reasons: string[]
  headline: string
}

/** Rule-based matching of today's vitals state × somatic map → a 3–5 minute care plan. */
export function buildPlan(mode: VitalsMode, vitals: Vitals, scan: ScanEntry[]): Plan {
  const scored = EXERCISES.map((ex) => {
    let score = 0
    for (const s of scan) {
      if (ex.regions.includes(s.region)) score += 2 + s.intensity * 0.6
      if (ex.regions.includes(s.region) && ex.textures.includes(s.texture)) score += 2.5
    }
    if (ex.modes.includes(mode)) score += 2
    // Autonomic downshift days: favour exhale-led, low-effort work over larger movement.
    if (mode === 'autonomic' && ex.approach === 'breath') score += 1.5
    if (mode === 'overload' && ex.approach === 'grounding') score += 1
    return { ex, score }
  }).sort((a, b) => b.score - a.score)

  const picked: Exercise[] = []
  let seconds = 0
  for (const { ex, score } of scored) {
    if (score <= 2 && picked.length >= 3) break
    if (seconds + exerciseSeconds(ex) > 300) continue
    picked.push(ex)
    seconds += exerciseSeconds(ex)
    if (seconds >= 200 && picked.length >= 3) break
  }

  // Breath-first ordering on low-HRV days; otherwise follow score order.
  if (mode === 'autonomic') picked.sort((a, b) => Number(b.approach === 'breath') - Number(a.approach === 'breath'))

  const reasons: string[] = []
  const hrvDiff = Math.round(((vitals.hrv - BASELINE.hrv) / BASELINE.hrv) * 100)
  if (hrvDiff <= -15) reasons.push(`HRV ${vitals.hrv}ms（個人基準比 ${hrvDiff}%）`)
  if (vitals.deepSleep < 50) reasons.push(`深い睡眠 ${vitals.deepSleep}分`)
  if (vitals.asymmetry > 6) reasons.push(`歩行非対称性 ${vitals.asymmetry}%`)
  if (vitals.steps > 15000) reasons.push(`歩数 ${vitals.steps.toLocaleString()}歩`)
  for (const s of [...scan].sort((a, b) => b.intensity - a.intensity).slice(0, 2)) {
    reasons.push(`${REGIONS[s.region].short}「${TEXTURES[s.texture].label}」${s.intensity}`)
  }

  const top = [...scan].sort((a, b) => b.intensity - a.intensity)[0]
  const headline = !top
    ? '今日は全身を軽く確かめるメニューです'
    : mode === 'autonomic'
      ? `強く伸ばさず、${REGIONS[top.region].short}の${shortTexture(top.texture)}を呼気で緩めるメニューです`
      : mode === 'overload'
        ? `動かしすぎた${REGIONS[top.region].short}の重さを、床に預けて戻すメニューです`
        : `${REGIONS[top.region].short}の${shortTexture(top.texture)}を、小さな動きで確かめるメニューです`

  return { exercises: picked, seconds, reasons, headline }
}

const shortTexture = (t: ScanEntry['texture']) =>
  ({ hard: '硬さ', taut: '突っ張り', heavy: '重だるさ', blocked: '詰まり', numb: '感覚の薄さ' })[t]

export function mainApproach(exs: Exercise[]): Approach {
  const count = new Map<Approach, number>()
  exs.forEach((e) => count.set(e.approach, (count.get(e.approach) ?? 0) + exerciseSeconds(e)))
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'breath'
}

export const modeLabel = (m: VitalsMode) => VITAL_PROFILES[m].label
