import type { Approach, RegionId, TextureId, Vitals, VitalsMode } from './types'

export const REGIONS: Record<RegionId, { name: string; short: string; zone: 'head' | 'trunk' | 'upper' | 'lower' }> = {
  jaw: { name: '顎・こめかみ', short: '顎', zone: 'head' },
  neck: { name: '首・後頭部', short: '首', zone: 'head' },
  chest: { name: '胸郭・みぞおち', short: '胸郭', zone: 'trunk' },
  upper_back: { name: '背中上部・肩甲骨間', short: '背中上部', zone: 'trunk' },
  shoulder_r: { name: '右肩', short: '右肩', zone: 'upper' },
  shoulder_l: { name: '左肩', short: '左肩', zone: 'upper' },
  abdomen: { name: '下腹部', short: '下腹部', zone: 'trunk' },
  lower_back: { name: '腰・仙骨まわり', short: '腰', zone: 'trunk' },
  hip_r: { name: '右股関節・臀部', short: '右股関節', zone: 'lower' },
  hip_l: { name: '左股関節・臀部', short: '左股関節', zone: 'lower' },
  thigh_r: { name: '右太もも', short: '右太もも', zone: 'lower' },
  thigh_l: { name: '左太もも', short: '左太もも', zone: 'lower' },
  knee_r: { name: '右膝', short: '右膝', zone: 'lower' },
  knee_l: { name: '左膝', short: '左膝', zone: 'lower' },
  calf_r: { name: '右ふくらはぎ', short: '右ふくらはぎ', zone: 'lower' },
  calf_l: { name: '左ふくらはぎ', short: '左ふくらはぎ', zone: 'lower' },
  foot_r: { name: '右足裏', short: '右足裏', zone: 'lower' },
  foot_l: { name: '左足裏', short: '左足裏', zone: 'lower' },
}

/** Positions on a 200×420 silhouette. Front view: the person's right side appears on the viewer's left. */
export const FRONT_POINTS: Partial<Record<RegionId, [number, number]>> = {
  jaw: [100, 50], neck: [100, 74], chest: [100, 120], shoulder_r: [62, 92], shoulder_l: [138, 92],
  abdomen: [100, 178], hip_r: [80, 236], hip_l: [120, 236], thigh_r: [80, 284], thigh_l: [120, 284],
  knee_r: [80, 332], knee_l: [120, 332], foot_r: [79, 404], foot_l: [121, 404],
}
export const BACK_POINTS: Partial<Record<RegionId, [number, number]>> = {
  neck: [100, 68], upper_back: [100, 118], shoulder_l: [62, 92], shoulder_r: [138, 92],
  lower_back: [100, 200], hip_l: [80, 242], hip_r: [120, 242], calf_l: [80, 360], calf_r: [120, 360],
}

export const TEXTURES: Record<TextureId, { label: string; hint: string }> = {
  hard: { label: '鉄板のように硬い', hint: '押しても返ってこない' },
  taut: { label: 'ゴムのように突っ張る', hint: '動かすと引っ張られる' },
  heavy: { label: '冷えて重だるい', hint: '血の巡りが遠い感じ' },
  blocked: { label: '奥が詰まる', hint: '呼吸や動きが奥で止まる' },
  numb: { label: '感覚が薄い', hint: 'そこにある実感が乏しい' },
}
export const TEXTURE_ORDER: TextureId[] = ['hard', 'taut', 'heavy', 'blocked', 'numb']

export const APPROACHES: Record<Approach, { label: string; desc: string }> = {
  breath: { label: '呼吸リリース', desc: '長い呼気と肋骨の沈みで、内側から緩める' },
  pandiculation: { label: 'パンディキュレーション', desc: 'ゆっくり縮めて、さらにゆっくり解く' },
  orienting: { label: '感覚オリエンティング', desc: '目・前庭・皮膚感覚から首と背中を緩める' },
  grounding: { label: '荷重・グラウンディング', desc: '重さを床に預けて、末端の感覚を取り戻す' },
}

export const AFTER_FEELS = ['通った感覚', '温かい', '軽い', '輪郭がはっきりした', '変化なし', 'かえって気になる']

export const VITAL_PROFILES: Record<VitalsMode, { label: string; caption: string; vitals: Vitals }> = {
  autonomic: {
    label: '自律神経低下・睡眠浅め',
    caption: 'HRVが基準より低く、深い睡眠が短い日のデータです',
    vitals: { hrv: 24, rhr: 72, deepSleep: 36, steps: 4120, asymmetry: 3.2 },
  },
  overload: {
    label: '活動量過多・下肢疲労',
    caption: '歩数が多く、歩行の左右差が広がっている日のデータです',
    vitals: { hrv: 47, rhr: 63, deepSleep: 71, steps: 18950, asymmetry: 8.1 },
  },
  steady: {
    label: '安定',
    caption: 'すべての指標が個人基準の範囲内にある日のデータです',
    vitals: { hrv: 42, rhr: 60, deepSleep: 82, steps: 8300, asymmetry: 2.4 },
  },
}

export const DEFAULT_SCAN = {
  autonomic: [
    { region: 'chest', texture: 'blocked', intensity: 4 },
    { region: 'neck', texture: 'hard', intensity: 3 },
  ],
  overload: [
    { region: 'calf_l', texture: 'heavy', intensity: 4 },
    { region: 'hip_l', texture: 'taut', intensity: 3 },
  ],
  steady: [{ region: 'upper_back', texture: 'taut', intensity: 2 }],
} as const
