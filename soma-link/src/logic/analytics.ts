import type { Approach, DayRecord, RegionId, TextureId } from '../data/types'
import { REGIONS } from '../data/catalog'

/** Personal baseline (rolling 60-day mean, mocked). */
export const BASELINE = { hrv: 41, rhr: 61, deepSleep: 74, steps: 8100, asymmetry: 2.8 }
export const HRV_LOW = 32 // baseline − 1 SD (mocked)

export const maxIntensity = (d: DayRecord, regions: RegionId[]) =>
  Math.max(0, ...d.scans.filter((s) => regions.includes(s.region)).map((s) => s.intensity))

export const TRUNK: RegionId[] = ['chest', 'neck', 'upper_back', 'jaw']
export const LOWER: RegionId[] = ['calf_l', 'calf_r', 'hip_l', 'hip_r', 'thigh_l', 'thigh_r', 'knee_l', 'knee_r', 'foot_l', 'foot_r']

export type FlagKind = 'autonomic' | 'load'
export function dayFlags(d: DayRecord): FlagKind[] {
  const f: FlagKind[] = []
  if (d.vitals.hrv < HRV_LOW && maxIntensity(d, TRUNK) >= 3) f.push('autonomic')
  if (d.vitals.asymmetry > 6 && maxIntensity(d, LOWER) >= 3) f.push('load')
  return f
}

export function pearson(xs: number[], ys: number[]) {
  const n = xs.length
  if (n < 3) return 0
  const mx = xs.reduce((a, b) => a + b, 0) / n
  const my = ys.reduce((a, b) => a + b, 0) / n
  let num = 0, dx = 0, dy = 0
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my)
    dx += (xs[i] - mx) ** 2
    dy += (ys[i] - my) ** 2
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0
}

export function regionLoad(days: DayRecord[]) {
  const map = new Map<RegionId, { days: number; sum: number; peak: number; textures: Map<TextureId, number> }>()
  for (const d of days)
    for (const s of d.scans) {
      const r = map.get(s.region) ?? { days: 0, sum: 0, peak: 0, textures: new Map() }
      r.days += 1
      r.sum += s.intensity
      r.peak = Math.max(r.peak, s.intensity)
      r.textures.set(s.texture, (r.textures.get(s.texture) ?? 0) + 1)
      map.set(s.region, r)
    }
  return [...map.entries()]
    .map(([region, r]) => ({
      region,
      name: REGIONS[region].name,
      days: r.days,
      mean: r.sum / r.days,
      peak: r.peak,
      load: r.sum,
      topTexture: [...r.textures.entries()].sort((a, b) => b[1] - a[1])[0][0],
      textures: r.textures,
    }))
    .sort((a, b) => b.load - a.load)
}

export function careResponse(days: DayRecord[]) {
  const by = new Map<Approach, { n: number; drop: number; improved: number; entries: number }>()
  let sessionDays = 0
  for (const d of days) {
    if (d.sessions.length) sessionDays++
    for (const s of d.sessions) {
      const r = by.get(s.approach) ?? { n: 0, drop: 0, improved: 0, entries: 0 }
      r.n++
      for (const e of s.results) {
        r.entries++
        r.drop += e.before - e.after
        if (e.after < e.before) r.improved++
      }
      by.set(s.approach, r)
    }
  }
  const scanDays = days.filter((d) => d.scans.length).length
  return {
    adherence: scanDays ? sessionDays / scanDays : 0,
    sessionDays,
    scanDays,
    approaches: [...by.entries()]
      .map(([approach, r]) => ({ approach, n: r.n, meanDrop: r.entries ? r.drop / r.entries : 0, improvedRate: r.entries ? r.improved / r.entries : 0 }))
      .sort((a, b) => b.meanDrop - a.meanDrop),
  }
}

export const fmtDate = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`
export const WEEKDAY = ['日', '月', '火', '水', '木', '金', '土']
