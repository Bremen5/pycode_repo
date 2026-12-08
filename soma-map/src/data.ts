// ─────────────────────────────────────────────────────────────
// SOMA-MAP domain model, master data and seed data (all mock)
// ─────────────────────────────────────────────────────────────

export type RegionId =
  | 'neck' | 'upperTrap' | 'scapula' | 'thorax' | 'lumbar'
  | 'pelvis' | 'hip' | 'thigh' | 'calf'
export type Side = 'L' | 'R' | 'C'
export type TextureId = 'jammed' | 'ironHard' | 'rubberTaut' | 'heavyDull' | 'coldStagnant' | 'numbLost'
export type Depth = 'surface' | 'middle' | 'deep'
export type ApproachId =
  | 'fascia' | 'trigger' | 'pnf' | 'mobilization' | 'drainage' | 'breath' | 'soothing' | 'heat'

export interface Mark {
  id: string
  region: RegionId
  side: Side
  textures: TextureId[]
  intensity: number // 1–5
  depth: Depth
}

export interface SensationMap {
  id: string
  createdAt: string
  marks: Mark[]
  context: string[]
  note: string
  status: 'submitted' | 'treated'
}

export interface Feedback {
  id: string
  mapId: string
  createdAt: string
  approaches: ApproachId[]
  post: Record<string, number> // markId -> post intensity (0–5)
  reductionPct: number
  note: string
}

export interface PatternStat {
  key: string // `${region}:${texture}`
  n: number
  avgReduction: number // 0–100
  best: ApproachId
  bestReduction: number
}

export interface ActivityEvent {
  id: string
  at: string
  kind: 'map' | 'feedback' | 'store'
  text: string
}

// ───────────── Master data ─────────────

export const REGIONS: Record<RegionId, { label: string; short: string; rom: string[]; caution?: string; bilateral: boolean }> = {
  neck: { label: '首・頸部', short: '首', bilateral: true, rom: ['頸椎の回旋・側屈（左右差）', '上位頸椎の屈曲（うなずき動作）'], caution: '頸部への強い回旋操作は避ける。めまい・しびれの有無を確認' },
  upperTrap: { label: '僧帽筋上部', short: '僧帽筋', bilateral: true, rom: ['肩甲骨の挙上・下制', '頸部側屈時の突っ張り感'] },
  scapula: { label: '肩甲骨周り', short: '肩甲骨', bilateral: true, rom: ['肩甲骨の内転・上方回旋', '肩関節屈曲 180° 到達時の代償'] },
  thorax: { label: '胸郭・肋骨', short: '胸郭', bilateral: true, rom: ['胸椎伸展・回旋', '深呼吸時の肋骨の拡張左右差'], caution: '肋骨への垂直圧は弱圧で。骨密度低下リスクを問診' },
  lumbar: { label: '腰部・腸腰筋周り', short: '腰部', bilateral: true, rom: ['体幹屈曲・伸展時の痛み誘発', 'トーマステスト（腸腰筋短縮）'], caution: '急性腰痛・下肢放散痛がある場合は施術を控え医療機関へ' },
  pelvis: { label: '骨盤・臀部', short: '骨盤', bilateral: true, rom: ['骨盤前後傾の可動性', '片脚立位での骨盤安定性'] },
  hip: { label: '股関節', short: '股関節', bilateral: true, rom: ['股関節屈曲・内旋（FADIR）', 'FABER テスト'] },
  thigh: { label: '大腿・ハムストリング', short: '大腿', bilateral: true, rom: ['SLR（下肢伸展挙上）角度', '膝伸展位での前屈'] },
  calf: { label: 'ふくらはぎ・足裏', short: 'ふくらはぎ', bilateral: true, rom: ['足関節背屈（膝伸展/屈曲）', '足底腱膜の伸張感'], caution: '片側のみの腫脹・熱感は静脈血栓の可能性。強擦禁止' },
}

export const TEXTURES: Record<TextureId, {
  label: string; hint: string; color: string; layer: Depth; pressure: string; approach: ApproachId[]; caution?: string
}> = {
  jammed: { label: '奥が詰まる', hint: '芯のあたりで何かが引っかかる', color: '#4f46e5', layer: 'deep', pressure: '深層へゆっくり垂直に沈め、持続圧 60–90 秒で待つ', approach: ['trigger', 'mobilization'] },
  ironHard: { label: '鉄板のように硬い', hint: '面で固まって押し返してくる', color: '#0d9488', layer: 'middle', pressure: '面で広く捉え、筋膜の滑走方向へ斜め 45° に剪断', approach: ['fascia', 'heat'] },
  rubberTaut: { label: 'ゴムのように突っ張る', hint: '動かすと引っ張られて戻される', color: '#e11d48', layer: 'middle', pressure: '圧より伸張。起始–停止を離す方向へ、呼吸に合わせて', approach: ['pnf', 'fascia'] },
  heavyDull: { label: '重だるい', hint: 'ずっしり、抜けない疲労感', color: '#ca8a04', layer: 'surface', pressure: '求心性のリズミカルな軽〜中圧。末梢から中枢へ', approach: ['drainage', 'breath'] },
  coldStagnant: { label: '冷え・滞り', hint: '冷たく、流れていない感じ', color: '#0284c7', layer: 'surface', pressure: '温熱併用。軽擦で循環を促し、圧は最小限に', approach: ['heat', 'drainage'], caution: '末梢循環障害・糖尿病の既往を確認' },
  numbLost: { label: '感覚が抜ける', hint: 'ぼんやり・自分の身体じゃない感じ', color: '#9333ea', layer: 'surface', pressure: '圧刺激は避け、軽いタッチで感覚の再入力（固有感覚）を促す', approach: ['soothing', 'breath'], caution: 'しびれ・感覚低下は神経症状の可能性。強圧禁止、神経学的テストを優先' },
}

export const APPROACHES: Record<ApproachId, { label: string; short: string }> = {
  fascia: { label: '筋膜リリース（面圧・剪断）', short: '筋膜リリース' },
  trigger: { label: '深層トリガーポイント持続圧', short: 'TP持続圧' },
  pnf: { label: 'PNF・アクティブストレッチ', short: 'PNFストレッチ' },
  mobilization: { label: '関節モビライゼーション', short: '関節モビ' },
  drainage: { label: '循環ドレナージュ（求心性軽擦）', short: 'ドレナージュ' },
  breath: { label: '呼吸誘導・胸郭リリース', short: '呼吸誘導' },
  soothing: { label: '神経鎮静タッチ・固有感覚入力', short: '鎮静タッチ' },
  heat: { label: '温熱（ホットストーン/蒸しタオル）', short: '温熱' },
}

export const DEPTH_LABEL: Record<Depth, string> = { surface: '表層', middle: '中間層', deep: '深層' }
export const SIDE_LABEL: Record<Side, string> = { L: '左', R: '右', C: '中央' }

export const CONTEXT_TAGS = ['デスクワーク 10h+', '睡眠が浅い', '冷え性', '運動不足', '長時間の運転', '月経周期の影響', 'ストレス高め', '最近ランニングを再開']

// ───────────── Client / store profile ─────────────

export const CLIENT = {
  name: '佐藤 美咲',
  kana: 'サトウ ミサキ',
  age: 34,
  job: 'IT企業 プロダクトマネージャー',
  visits: 3,
  sleep: '平均 5.5h・中途覚醒あり',
  wearable: { hrv: 31, restingHr: 68, steps: 4120, sleepScore: 62 },
}

export const STORE = { name: 'ととのい整体院 表参道', practitioner: '高橋 健太（柔道整復師）' }

// ───────────── Seed sessions ─────────────

const d = (daysAgo: number, h = 19) => {
  const t = new Date()
  t.setDate(t.getDate() - daysAgo)
  t.setHours(h, 0, 0, 0)
  return t.toISOString()
}

export const SEED_MAPS: SensationMap[] = [
  {
    id: 'map-001', createdAt: d(28), status: 'treated', context: ['デスクワーク 10h+', '睡眠が浅い'], note: '右の肩甲骨の内側が鉄板みたい。夕方になると首まで重い。',
    marks: [
      { id: 'm1a', region: 'scapula', side: 'R', textures: ['ironHard'], intensity: 5, depth: 'middle' },
      { id: 'm1b', region: 'upperTrap', side: 'R', textures: ['heavyDull'], intensity: 4, depth: 'surface' },
      { id: 'm1c', region: 'pelvis', side: 'L', textures: ['heavyDull'], intensity: 3, depth: 'middle' },
    ],
  },
  {
    id: 'map-002', createdAt: d(14), status: 'treated', context: ['デスクワーク 10h+', '睡眠が浅い', '冷え性'], note: '肩甲骨は少しマシ。今度は骨盤の左奥が詰まる感じ。足先が冷える。',
    marks: [
      { id: 'm2a', region: 'scapula', side: 'R', textures: ['ironHard', 'jammed'], intensity: 4, depth: 'middle' },
      { id: 'm2b', region: 'pelvis', side: 'L', textures: ['jammed'], intensity: 4, depth: 'deep' },
      { id: 'm2c', region: 'calf', side: 'C', textures: ['coldStagnant'], intensity: 3, depth: 'surface' },
    ],
  },
]

export const SEED_FEEDBACK: Feedback[] = [
  { id: 'fb-001', mapId: 'map-001', createdAt: d(28, 20), approaches: ['fascia', 'heat', 'drainage'], post: { m1a: 2, m1b: 1, m1c: 2 }, reductionPct: 58, note: '右肩甲骨内側、菱形筋の中間層に強い癒着感。面圧で緩む。' },
  { id: 'fb-002', mapId: 'map-002', createdAt: d(14, 20), approaches: ['fascia', 'trigger', 'heat'], post: { m2a: 1, m2b: 2, m2c: 1 }, reductionPct: 64, note: '左中殿筋〜梨状筋の深層に TP。90 秒持続圧で詰まり感が抜けたと本人談。' },
]

// Today's pre-filled draft — what the client is drawing right now.
export const SEED_DRAFT: Mark[] = [
  { id: 'd1', region: 'scapula', side: 'R', textures: ['ironHard', 'jammed'], intensity: 4, depth: 'middle' },
  { id: 'd2', region: 'neck', side: 'R', textures: ['rubberTaut'], intensity: 3, depth: 'middle' },
  { id: 'd3', region: 'pelvis', side: 'L', textures: ['jammed', 'heavyDull'], intensity: 4, depth: 'deep' },
  { id: 'd4', region: 'thorax', side: 'C', textures: ['numbLost'], intensity: 2, depth: 'surface' },
]
export const SEED_DRAFT_NOTE = '今週はリリース前で睡眠 5 時間。右の肩甲骨の内側がまた鉄板。左のお尻の奥が詰まって、座っていると重い。呼吸が浅くて胸のあたりがぼんやりする。'
export const SEED_DRAFT_CONTEXT = ['デスクワーク 10h+', '睡眠が浅い', 'ストレス高め']

// ───────────── Platform-level seed (data moat) ─────────────

export const BASE_KPI = {
  totalMaps: 48_216,
  learningSamples: 19_384,
  stores: 128,
  practitioners: 412,
  arpaMonthly: 29_800, // 円 / 店舗 / 月
  repeatBefore: 41.8,
  repeatAfter: 63.2,
  firstVisitHearingMin: { before: 14.5, after: 5.2 },
}

// Monthly cumulative learning samples (for the growth chart)
export const SAMPLE_HISTORY = [
  { m: '1月', v: 2_140 }, { m: '2月', v: 3_310 }, { m: '3月', v: 4_720 }, { m: '4月', v: 6_380 },
  { m: '5月', v: 8_120 }, { m: '6月', v: 9_950 }, { m: '7月', v: 11_640 }, { m: '8月', v: 13_210 },
  { m: '9月', v: 14_820 }, { m: '10月', v: 16_390 }, { m: '11月', v: 17_960 },
]
export const STORE_HISTORY = [38, 44, 51, 60, 68, 77, 86, 94, 103, 112, 121, 128]

const P = (key: string, n: number, avgReduction: number, best: ApproachId, bestReduction: number): PatternStat => ({ key, n, avgReduction, best, bestReduction })

export const SEED_PATTERNS: PatternStat[] = [
  P('scapula:ironHard', 3_412, 61.4, 'fascia', 72.1),
  P('upperTrap:heavyDull', 2_986, 57.9, 'drainage', 66.3),
  P('pelvis:jammed', 2_214, 54.2, 'trigger', 69.8),
  P('lumbar:jammed', 2_105, 49.6, 'mobilization', 60.4),
  P('neck:rubberTaut', 1_877, 52.8, 'pnf', 63.5),
  P('hip:rubberTaut', 1_402, 58.3, 'pnf', 67.0),
  P('calf:coldStagnant', 1_356, 62.7, 'heat', 71.9),
  P('thigh:rubberTaut', 1_198, 55.1, 'pnf', 64.2),
  P('thorax:numbLost', 486, 38.4, 'breath', 51.7),
  P('pelvis:heavyDull', 1_640, 50.9, 'drainage', 58.8),
  P('scapula:jammed', 1_310, 53.7, 'trigger', 65.2),
  P('thorax:ironHard', 902, 47.5, 'breath', 59.6),
]

export const SEED_ACTIVITY: ActivityEvent[] = [
  { id: 'a1', at: d(0, 14), kind: 'feedback', text: 'からだ工房 横浜：腰部×奥が詰まる → 関節モビ（-62%）' },
  { id: 'a2', at: d(0, 13), kind: 'map', text: 'Re:Body 福岡天神：感覚マップ受信（4部位）' },
  { id: 'a3', at: d(0, 12), kind: 'store', text: '新規導入：パーソナルジム LIFT 梅田（Pro プラン）' },
  { id: 'a4', at: d(0, 11), kind: 'feedback', text: 'ととのい整体院 表参道：肩甲骨×鉄板 → 筋膜リリース（-71%）' },
]

// ───────────── Translation engine (mock "AI") ─────────────

export interface Briefing {
  headline: string
  layers: { depth: Depth; regions: string[] }[]
  pressure: { region: string; text: string; color: string }[]
  rom: string[]
  cautions: { level: 'stop' | 'warn' | 'info'; text: string }[]
  asymmetry?: string
  recommended: { approach: ApproachId; reason: string; expected: number }[]
  priority: Mark[]
}

export const markLabel = (m: Mark) => `${m.side === 'C' ? '' : SIDE_LABEL[m.side]}${REGIONS[m.region].label}`

export function translate(map: SensationMap, patterns: PatternStat[]): Briefing {
  const priority = [...map.marks].sort((a, b) => b.intensity * (b.depth === 'deep' ? 1.2 : 1) - a.intensity * (a.depth === 'deep' ? 1.2 : 1))

  const layerMap: Record<Depth, Set<string>> = { surface: new Set(), middle: new Set(), deep: new Set() }
  map.marks.forEach((m) => layerMap[m.depth].add(markLabel(m)))
  const layers = (['deep', 'middle', 'surface'] as Depth[]).filter((dd) => layerMap[dd].size).map((dd) => ({ depth: dd, regions: [...layerMap[dd]] }))

  const pressure = priority.map((m) => {
    const t = TEXTURES[m.textures[0]]
    return { region: markLabel(m), text: t.pressure + (m.textures.length > 1 ? `／併存「${TEXTURES[m.textures[1]].label}」→ ${TEXTURES[m.textures[1]].pressure.split('。')[0]}` : ''), color: t.color }
  })

  const rom = [...new Set(priority.flatMap((m) => REGIONS[m.region].rom))].slice(0, 6)

  const cautions: Briefing['cautions'] = []
  map.marks.forEach((m) => {
    m.textures.forEach((t) => { const c = TEXTURES[t].caution; if (c) cautions.push({ level: t === 'numbLost' ? 'stop' : 'warn', text: `${markLabel(m)}：${c}` }) })
    const rc = REGIONS[m.region].caution
    if (rc && m.intensity >= 3) cautions.push({ level: 'warn', text: `${REGIONS[m.region].label}：${rc}` })
    if (m.intensity >= 5) cautions.push({ level: 'warn', text: `${markLabel(m)} は強度 5。初手は弱圧で反応を見る（防御性収縮の回避）` })
  })
  if (map.context.includes('睡眠が浅い') || map.context.includes('ストレス高め'))
    cautions.push({ level: 'info', text: '睡眠不足・高ストレス：交感神経優位の可能性。施術前半は呼吸誘導で副交感へ切り替え、強刺激は後半に' })

  // asymmetry
  const r = map.marks.filter((m) => m.side === 'R').map((m) => REGIONS[m.region].short)
  const l = map.marks.filter((m) => m.side === 'L').map((m) => REGIONS[m.region].short)
  const asymmetry = r.length && l.length ? `右上半身（${r.join('・')}）× 左下半身（${l.join('・')}）の対角パターン。体幹の回旋代償（右肩下がり・左骨盤後傾）を疑い、立位で確認` : undefined

  // recommendation using the pattern database (the data moat)
  const score = new Map<ApproachId, { s: number; reasons: string[]; exp: number[] }>()
  priority.forEach((m, i) => {
    const w = m.intensity * (1 - i * 0.12)
    m.textures.forEach((t) => {
      const p = patterns.find((pp) => pp.key === `${m.region}:${t}`)
      const add = (a: ApproachId, v: number, why: string, exp?: number) => {
        const cur = score.get(a) ?? { s: 0, reasons: [], exp: [] }
        cur.s += v; if (!cur.reasons.includes(why)) cur.reasons.push(why); if (exp) cur.exp.push(exp)
        score.set(a, cur)
      }
      if (p) add(p.best, w * 1.6, `${REGIONS[m.region].short}×${TEXTURES[t].label}（n=${p.n.toLocaleString()}）`, p.bestReduction)
      TEXTURES[t].approach.forEach((a) => add(a, w * 0.8, `${TEXTURES[t].label}の質感`))
    })
  })
  if (map.context.includes('睡眠が浅い') || map.context.includes('ストレス高め')) {
    const cur = score.get('breath') ?? { s: 0, reasons: [], exp: [] }
    cur.s += 4; cur.reasons.push('自律神経コンテキスト'); score.set('breath', cur)
  }
  const recommended = [...score.entries()].sort((a, b) => b[1].s - a[1].s).slice(0, 3).map(([a, v]) => ({
    approach: a,
    reason: v.reasons.slice(0, 2).join(' / '),
    expected: v.exp.length ? Math.round(v.exp.reduce((x, y) => x + y, 0) / v.exp.length) : 52,
  }))

  const top = priority[0]
  const headline = top
    ? `最優先は「${markLabel(top)}」の${DEPTH_LABEL[top.depth]}。${TEXTURES[top.textures[0]].label}が主訴で、${asymmetry ? '対角の連鎖を前提に全身で組み立てる' : '局所から周辺へ広げる'}セッションを推奨`
    : '入力された感覚がありません'

  return { headline, layers, pressure, rom, cautions: dedupe(cautions), asymmetry, recommended, priority }
}

function dedupe<T extends { text: string }>(arr: T[]) {
  const s = new Set<string>()
  return arr.filter((x) => (s.has(x.text) ? false : (s.add(x.text), true)))
}

export const uid = () => Math.random().toString(36).slice(2, 9)
