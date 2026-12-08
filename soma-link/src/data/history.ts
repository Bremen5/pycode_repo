import type { AfterEntry, Approach, DayRecord, RegionId, ScanEntry, Session, TextureId } from './types'

/** Deterministic PRNG so the demo looks identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/**
 * 29 past days of mock data. Two planted patterns, so the report has something real to find:
 *  - stress weeks: HRV drops, deep sleep shortens, chest "blocked" + neck "hard" rise
 *  - long-walk days: steps and gait asymmetry rise, left calf "heavy" + left hip "taut" rise
 */
export function generateHistory(today: Date): DayRecord[] {
  const rnd = mulberry32(20261208)
  const days: DayRecord[] = []
  const stressDays = new Set([3, 4, 5, 6, 13, 14, 15, 21, 22, 26, 27])
  const walkDays = new Set([1, 8, 9, 17, 18, 24])

  for (let i = 0; i < 29; i++) {
    const date = new Date(today)
    date.setDate(today.getDate() - (29 - i))
    const stress = stressDays.has(i)
    const walk = walkDays.has(i)

    const hrv = Math.round(stress ? 22 + rnd() * 9 : 37 + rnd() * 12)
    const vitals = {
      hrv,
      rhr: Math.round(stress ? 68 + rnd() * 6 : 58 + rnd() * 5),
      deepSleep: Math.round(stress ? 32 + rnd() * 18 : 64 + rnd() * 26),
      steps: Math.round(walk ? 15500 + rnd() * 5000 : 5200 + rnd() * 4500),
      asymmetry: +(walk ? 6.4 + rnd() * 2.4 : 2 + rnd() * 1.8).toFixed(1),
    }

    const scans: ScanEntry[] = []
    const push = (region: RegionId, texture: TextureId, base: number) =>
      scans.push({ region, texture, intensity: clamp(Math.round(base + (rnd() - 0.5) * 1.4), 1, 5) })

    if (stress) {
      push('chest', 'blocked', 3.8)
      if (rnd() > 0.3) push('neck', 'hard', 3.2)
      if (rnd() > 0.6) push('jaw', 'hard', 2.5)
    } else if (rnd() > 0.55) {
      push('chest', rnd() > 0.5 ? 'blocked' : 'taut', 1.6)
    }
    if (walk) {
      push('calf_l', 'heavy', 3.7)
      push('hip_l', 'taut', 3)
    } else if (rnd() > 0.7) {
      push('lower_back', 'hard', 2)
    }
    if (rnd() > 0.75) push('shoulder_r', 'taut', 2.2)
    if (i > 18 && rnd() > 0.6) push('foot_l', 'numb', 1.8)

    // Home care: ~70% adherence, a little better in the second half.
    const sessions: Session[] = []
    if (scans.length && rnd() < (i < 14 ? 0.6 : 0.8)) {
      const approach = pickApproach(scans)
      const results: AfterEntry[] = scans.map((s) => {
        const drop = responseDrop(approach, s, rnd)
        return {
          region: s.region,
          before: s.intensity,
          after: clamp(s.intensity - drop, 0, 5),
          textureBefore: s.texture,
          feel: drop >= 2 ? '通った感覚' : drop === 1 ? '軽い' : '変化なし',
        }
      })
      sessions.push({ id: `h${i}`, exerciseIds: [], approach, results, at: '21:30' })
    }
    days.push({ date, vitals, scans, sessions })
  }
  return days
}

function pickApproach(scans: ScanEntry[]): Approach {
  const top = [...scans].sort((a, b) => b.intensity - a.intensity)[0]
  if (top.region === 'chest' || top.region === 'jaw') return 'breath'
  if (top.region === 'neck') return 'orienting'
  if (top.texture === 'heavy' || top.texture === 'numb') return 'grounding'
  return 'pandiculation'
}

/** Planted response profile: chest responds to breath, limbs respond to grounding, etc. */
function responseDrop(approach: Approach, s: ScanEntry, rnd: () => number) {
  const fit: Record<Approach, TextureId[]> = {
    breath: ['blocked', 'hard'],
    orienting: ['hard'],
    pandiculation: ['taut', 'hard'],
    grounding: ['heavy', 'numb'],
  }
  const good = fit[approach].includes(s.texture)
  return Math.round((good ? 1.6 : 0.5) + rnd() * 1.2)
}
