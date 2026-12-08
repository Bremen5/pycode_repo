export type RegionId =
  | 'jaw' | 'neck' | 'chest' | 'upper_back' | 'shoulder_r' | 'shoulder_l'
  | 'abdomen' | 'lower_back' | 'hip_r' | 'hip_l' | 'thigh_r' | 'thigh_l'
  | 'knee_r' | 'knee_l' | 'calf_r' | 'calf_l' | 'foot_r' | 'foot_l'

export type TextureId = 'hard' | 'taut' | 'heavy' | 'blocked' | 'numb'

export type VitalsMode = 'autonomic' | 'overload' | 'steady'

export type Approach = 'breath' | 'pandiculation' | 'orienting' | 'grounding'

export interface ScanEntry {
  region: RegionId
  texture: TextureId
  intensity: number // 1-5
}

export interface Vitals {
  hrv: number // ms (SDNN)
  rhr: number // bpm
  deepSleep: number // min
  steps: number
  asymmetry: number // %
}

export interface AfterEntry {
  region: RegionId
  before: number
  after: number
  textureBefore: TextureId
  feel: string
}

export interface Session {
  id: string
  exerciseIds: string[]
  approach: Approach
  results: AfterEntry[]
  at: string // HH:MM
}

export interface DayRecord {
  date: Date
  vitals: Vitals
  scans: ScanEntry[]
  sessions: Session[]
}
