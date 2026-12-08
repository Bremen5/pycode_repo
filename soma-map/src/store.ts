import { useCallback, useEffect, useState } from 'react'
import {
  type ActivityEvent, type ApproachId, type Feedback, type Mark, type PatternStat, type SensationMap,
  APPROACHES, REGIONS, SEED_ACTIVITY, SEED_DRAFT, SEED_DRAFT_CONTEXT, SEED_DRAFT_NOTE, SEED_FEEDBACK,
  SEED_MAPS, SEED_PATTERNS, STORE, TEXTURES, uid,
} from './data'

export interface AppState {
  maps: SensationMap[]
  feedback: Feedback[]
  draft: { marks: Mark[]; note: string; context: string[] }
  patterns: PatternStat[]
  delta: { maps: number; samples: number; stores: number }
  activity: ActivityEvent[]
  lastUpdate?: { at: string; samples: number; keys: string[]; reduction: number }
}

const KEY = 'soma-map/v1'

const initial = (): AppState => ({
  maps: SEED_MAPS,
  feedback: SEED_FEEDBACK,
  draft: { marks: SEED_DRAFT, note: SEED_DRAFT_NOTE, context: SEED_DRAFT_CONTEXT },
  patterns: SEED_PATTERNS,
  delta: { maps: 0, samples: 0, stores: 0 },
  activity: SEED_ACTIVITY,
})

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as AppState
  } catch { /* ignore */ }
  return initial()
}

export function useAppStore() {
  const [state, setState] = useState<AppState>(load)

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage unavailable */ } }, [state])

  const setDraft = useCallback((draft: AppState['draft']) => setState((s) => ({ ...s, draft })), [])

  const submitMap = useCallback(() => {
    setState((s) => {
      const map: SensationMap = {
        id: `map-${uid()}`, createdAt: new Date().toISOString(), status: 'submitted',
        marks: s.draft.marks.map((m) => ({ ...m, id: uid() })), note: s.draft.note, context: s.draft.context,
      }
      return {
        ...s,
        maps: [...s.maps, map],
        delta: { ...s.delta, maps: s.delta.maps + 1 },
        activity: [{ id: uid(), at: map.createdAt, kind: 'map' as const, text: `${STORE.name}：感覚マップ受信（${map.marks.length}部位・${map.marks.reduce((a, m) => a + m.textures.length, 0)}質感）` }, ...s.activity].slice(0, 30),
      }
    })
  }, [])

  const submitFeedback = useCallback((mapId: string, approaches: ApproachId[], post: Record<string, number>, note: string) => {
    setState((s) => {
      const map = s.maps.find((m) => m.id === mapId)
      if (!map) return s
      const pre = map.marks.reduce((a, m) => a + m.intensity, 0)
      const after = map.marks.reduce((a, m) => a + (post[m.id] ?? m.intensity), 0)
      const reductionPct = Math.round((1 - after / pre) * 100)

      const patterns = [...s.patterns]
      const keys: string[] = []
      let samples = 0
      map.marks.forEach((m) => {
        const red = Math.round((1 - (post[m.id] ?? m.intensity) / m.intensity) * 1000) / 10
        m.textures.forEach((t) => {
          samples++
          const key = `${m.region}:${t}`
          keys.push(key)
          const i = patterns.findIndex((p) => p.key === key)
          if (i >= 0) {
            const p = patterns[i]
            // Demo amplification: each live sample is weighted as a batch from the network (×40) so the change is visible.
            const w = 40
            const avg = (p.avgReduction * p.n + red * w) / (p.n + w)
            const best = approaches.includes(p.best) ? (p.bestReduction * p.n + red * w) / (p.n + w) : p.bestReduction
            patterns[i] = { ...p, n: p.n + 1, avgReduction: Math.round(avg * 10) / 10, bestReduction: Math.round(best * 10) / 10 }
          } else {
            patterns.push({ key, n: 1, avgReduction: red, best: approaches[0] ?? TEXTURES[t].approach[0], bestReduction: red })
          }
        })
      })

      const fb: Feedback = { id: `fb-${uid()}`, mapId, createdAt: new Date().toISOString(), approaches, post, reductionPct, note }
      const top = map.marks[0]
      return {
        ...s,
        maps: s.maps.map((m) => (m.id === mapId ? { ...m, status: 'treated' as const } : m)),
        feedback: [...s.feedback, fb],
        patterns,
        delta: { ...s.delta, samples: s.delta.samples + samples },
        lastUpdate: { at: fb.createdAt, samples, keys, reduction: reductionPct },
        activity: [{
          id: uid(), at: fb.createdAt, kind: 'feedback' as const,
          text: `${STORE.name}：${top ? REGIONS[top.region].short + '×' + TEXTURES[top.textures[0]].label : ''} → ${approaches.map((a) => APPROACHES[a].short).join('+')}（-${reductionPct}%）`,
        }, ...s.activity].slice(0, 30),
      }
    })
  }, [])

  const reset = useCallback(() => { try { localStorage.removeItem(KEY) } catch { /* ignore */ } setState(initial()) }, [])

  return { state, setDraft, submitMap, submitFeedback, reset }
}

export type Store = ReturnType<typeof useAppStore>
