import type { Approach, RegionId, TextureId, VitalsMode } from './types'

export interface Cue {
  /** What the person should notice. Large text in the player. */
  cue: string
  /** Small supporting instruction. */
  sub: string
  seconds: number
}

export interface Exercise {
  id: string
  title: string
  approach: Approach
  posture: string
  regions: RegionId[]
  textures: TextureId[]
  modes: VitalsMode[]
  breath: { inhale: number; exhale: number }
  cues: Cue[]
}

export const EXERCISES: Exercise[] = [
  {
    id: 'rib-sink',
    title: '肋骨の沈みを感じる呼吸リリース',
    approach: 'breath',
    posture: '仰向けで膝を立てる',
    regions: ['chest', 'upper_back', 'abdomen'],
    textures: ['blocked', 'hard'],
    modes: ['autonomic'],
    breath: { inhale: 4, exhale: 7 },
    cues: [
      { cue: '吐くたびに、肋骨の下側が床へ沈んでいく重さ', sub: '伸ばそうとせず、沈むのを待ちます', seconds: 30 },
      { cue: 'みぞおちの奥が、ふっと広がる瞬間', sub: '広がらなくても大丈夫。探すだけで十分です', seconds: 30 },
      { cue: '背中の床との接地面が、少し増えた感じ', sub: '呼吸は鼻から、吐く息を長めに', seconds: 25 },
    ],
  },
  {
    id: 'hum-exhale',
    title: '長い呼気のハミング',
    approach: 'breath',
    posture: '座って背もたれに預ける',
    regions: ['chest', 'neck', 'jaw'],
    textures: ['blocked', 'numb', 'hard'],
    modes: ['autonomic', 'steady'],
    breath: { inhale: 4, exhale: 8 },
    cues: [
      { cue: '喉と胸の内側に、細かな振動が広がる', sub: '「ん〜」と小さくハミングしながら吐きます', seconds: 30 },
      { cue: '振動が止んだあと、胸に残る静けさ', sub: '次の吸気は自然に入ってくるまで待ちます', seconds: 25 },
    ],
  },
  {
    id: 'eye-orient',
    title: '目線で首をほどくオリエンティング',
    approach: 'orienting',
    posture: '座る、または仰向け',
    regions: ['neck', 'jaw', 'upper_back', 'shoulder_r', 'shoulder_l'],
    textures: ['hard', 'taut'],
    modes: ['autonomic', 'steady'],
    breath: { inhale: 4, exhale: 6 },
    cues: [
      { cue: '目だけを右へ。首の後ろが、ついていきたがる感覚', sub: '首は動かさず、目だけゆっくり', seconds: 25 },
      { cue: '目を戻すと、後頭部の付け根がゆるむ', sub: '左側も同じように', seconds: 25 },
      { cue: '首を回したとき、引っかかりが手前に移っている', sub: '小さく、痛みの出ない範囲で', seconds: 20 },
    ],
  },
  {
    id: 'scap-pandi',
    title: '肩甲骨のパンディキュレーション',
    approach: 'pandiculation',
    posture: '横向きに寝る',
    regions: ['shoulder_r', 'shoulder_l', 'upper_back', 'neck'],
    textures: ['hard', 'taut'],
    modes: ['steady', 'autonomic', 'overload'],
    breath: { inhale: 4, exhale: 6 },
    cues: [
      { cue: '肩甲骨を背骨へ寄せて、縮んでいく密度', sub: '30%の力で、ゆっくり5秒', seconds: 20 },
      { cue: '解くときに、肩が床側へ溶けていく', sub: '縮めた倍の時間をかけて解きます', seconds: 25 },
      { cue: '左右の肩の重さの違いに気づく', sub: '反対側も同じように', seconds: 25 },
    ],
  },
  {
    id: 'pelvic-rock',
    title: '骨盤の小さな揺らぎ',
    approach: 'pandiculation',
    posture: '仰向けで膝を立てる',
    regions: ['lower_back', 'hip_r', 'hip_l', 'abdomen'],
    textures: ['hard', 'taut', 'blocked'],
    modes: ['overload', 'steady'],
    breath: { inhale: 4, exhale: 6 },
    cues: [
      { cue: '腰が床に近づき、また離れる、そのわずかな往復', sub: '動きは1〜2cmで十分です', seconds: 30 },
      { cue: '仙骨のあたりが、床の上で丸く転がる感覚', sub: '揺らぎを少しずつ小さくしていきます', seconds: 25 },
    ],
  },
  {
    id: 'hip-pandi',
    title: '股関節のスロー・パンディキュレーション',
    approach: 'pandiculation',
    posture: '仰向けで片膝を立てる',
    regions: ['hip_r', 'hip_l', 'thigh_r', 'thigh_l', 'knee_r', 'knee_l'],
    textures: ['taut', 'hard'],
    modes: ['overload'],
    breath: { inhale: 4, exhale: 6 },
    cues: [
      { cue: 'お尻の奥がきゅっと縮み、膝が外へ倒れる', sub: '倒すのではなく、縮めた結果として倒れる', seconds: 25 },
      { cue: '戻すときに、股関節の前側が長くなる', sub: '倍の時間をかけてゆっくり戻します', seconds: 25 },
      { cue: '左右で、脚の重さに差がなくなっていく', sub: '反対側も同じように', seconds: 25 },
    ],
  },
  {
    id: 'calf-ground',
    title: 'ふくらはぎの重さを床に預ける',
    approach: 'grounding',
    posture: '仰向けで脚を椅子に乗せる',
    regions: ['calf_r', 'calf_l', 'knee_r', 'knee_l', 'foot_r', 'foot_l'],
    textures: ['heavy', 'taut', 'numb'],
    modes: ['overload'],
    breath: { inhale: 4, exhale: 6 },
    cues: [
      { cue: 'ふくらはぎの重さが、椅子の座面に広がっていく', sub: '足首は力を抜いたまま', seconds: 30 },
      { cue: '足先へ、ぬくもりがじんわり降りてくる', sub: '足指を小さく閉じて開くのを3回', seconds: 30 },
    ],
  },
  {
    id: 'sole-map',
    title: '足裏の感覚マッピング',
    approach: 'grounding',
    posture: '立つ、または座って足を床に',
    regions: ['foot_r', 'foot_l', 'calf_r', 'calf_l', 'knee_r', 'knee_l'],
    textures: ['numb', 'heavy'],
    modes: ['overload', 'steady', 'autonomic'],
    breath: { inhale: 4, exhale: 6 },
    cues: [
      { cue: 'かかと、小指側、親指の付け根。三点の重さの違い', sub: '体重を前後左右に、ごく小さく移します', seconds: 25 },
      { cue: '左右の足裏で、床の感じ方が近づいてくる', sub: '感じにくい側に、少しだけ長く乗ります', seconds: 25 },
    ],
  },
  {
    id: 'jaw-release',
    title: '顎と舌のゆるめ',
    approach: 'orienting',
    posture: '座って目を閉じる',
    regions: ['jaw', 'neck'],
    textures: ['hard', 'taut', 'blocked'],
    modes: ['autonomic', 'steady'],
    breath: { inhale: 4, exhale: 6 },
    cues: [
      { cue: '舌が上顎から離れて、口の中に空間ができる', sub: '奥歯を軽く離します', seconds: 25 },
      { cue: 'こめかみの張りが、耳の後ろへ流れていく', sub: '指先で耳たぶを軽く外へ', seconds: 25 },
    ],
  },
]

export const EXERCISE_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e])) as Record<string, Exercise>

export const exerciseSeconds = (e: Exercise) => e.cues.reduce((s, c) => s + c.seconds, 0)
