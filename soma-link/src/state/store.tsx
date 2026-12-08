import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import { DEFAULT_SCAN, VITAL_PROFILES } from '../data/catalog'
import { generateHistory } from '../data/history'
import type { DayRecord, RegionId, ScanEntry, Session, VitalsMode } from '../data/types'

export type View = 'home' | 'care' | 'report' | 'insights'

interface State {
  view: View
  mode: VitalsMode
  scan: ScanEntry[]
  past: DayRecord[]
  todaySessions: Session[]
  /** Records added by this demo session: vitals samples, scan entries, care sessions, before/after pairs. */
  addedRecords: number
  lastEvent: { text: string; at: number } | null
}

type Action =
  | { type: 'nav'; view: View }
  | { type: 'mode'; mode: VitalsMode }
  | { type: 'upsertScan'; entry: ScanEntry }
  | { type: 'removeScan'; region: RegionId }
  | { type: 'clearScan' }
  | { type: 'completeSession'; session: Session }
  | { type: 'dismissEvent' }

const today = new Date()
today.setHours(0, 0, 0, 0)

const init: State = {
  view: 'home',
  mode: 'autonomic',
  scan: DEFAULT_SCAN.autonomic.map((s) => ({ ...s })),
  past: generateHistory(today),
  todaySessions: [],
  addedRecords: 0,
  lastEvent: null,
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'nav':
      return { ...s, view: a.view }
    case 'mode':
      return {
        ...s,
        mode: a.mode,
        scan: s.todaySessions.length ? s.scan : DEFAULT_SCAN[a.mode].map((x) => ({ ...x })),
        addedRecords: s.addedRecords + 5,
      }
    case 'upsertScan': {
      const exists = s.scan.some((x) => x.region === a.entry.region)
      return {
        ...s,
        scan: exists ? s.scan.map((x) => (x.region === a.entry.region ? a.entry : x)) : [...s.scan, a.entry],
        addedRecords: s.addedRecords + (exists ? 0 : 1),
      }
    }
    case 'removeScan':
      return { ...s, scan: s.scan.filter((x) => x.region !== a.region) }
    case 'clearScan':
      return { ...s, scan: [] }
    case 'completeSession':
      return {
        ...s,
        todaySessions: [...s.todaySessions, a.session],
        // The post-care state becomes today's map, so the next plan starts from where the body is now.
        scan: s.scan
          .map((x) => {
            const r = a.session.results.find((e) => e.region === x.region)
            return r ? { ...x, intensity: r.after } : x
          })
          .filter((x) => x.intensity > 0),
        addedRecords: s.addedRecords + 1 + a.session.results.length * 2 + a.session.exerciseIds.length,
        lastEvent: { text: 'ケアの記録を診察室レポートに反映しました', at: Date.now() },
      }
    case 'dismissEvent':
      return { ...s, lastEvent: null }
  }
}

const Ctx = createContext<{ state: State; dispatch: React.Dispatch<Action>; days: DayRecord[]; todayRecord: DayRecord } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, init)
  const value = useMemo(() => {
    // Today's record: first scan before any care, so the heatmap shows what the person brought to the day.
    const firstScan = state.todaySessions.length
      ? state.todaySessions[0].results.map((r) => ({ region: r.region, texture: r.textureBefore, intensity: r.before }))
      : state.scan
    const todayRecord: DayRecord = {
      date: today,
      vitals: VITAL_PROFILES[state.mode].vitals,
      scans: firstScan,
      sessions: state.todaySessions,
    }
    return { state, dispatch, days: [...state.past, todayRecord], todayRecord }
  }, [state])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('StoreProvider missing')
  return v
}

/** Platform-wide records before this demo session (mock). */
export const PLATFORM_BASE_RECORDS = 1_284_316
