// ─────────────────────────────────────────────────────────────
//  コピーライティング & ダミーデータ
// ─────────────────────────────────────────────────────────────

// 暦の主題（優先度の高いものが一日の「顔」になる）
export const THEMES = {
  tensha: {
    title: '天が赦す日',
    eyebrow: '暦の上で、最上の吉日',
    insight: ['すべてが赦される日。', 'ためらいを、そっと手放してみる。'],
    meaning:
      '天赦日は、天がすべての罪を赦すとされる、年に五、六度だけ巡ってくる日。何かを始めること、決めることの背中を、静かに、けれど確かに押してくれます。',
    suggestions: [
      { icon: 'Sprout', text: 'ずっと温めてきた計画に、最初の一手を打つ' },
      { icon: 'Wallet', text: '新しい財布や手帳を、今日からおろす' },
      { icon: 'Feather', text: '自分に向けて、小さな赦しの言葉を書く' },
    ],
  },
  ichiryu: {
    title: '種を蒔く日',
    eyebrow: '一粒が、万倍に実る',
    insight: ['今日蒔いた小さな一粒が、', 'いつか静かに実を結ぶ。'],
    meaning:
      '一粒の籾が万倍の稲穂に実るように、今日始めたことは大きく育つとされる日。ただし、借りることや尖った言葉も同じように膨らむと言われます。',
    suggestions: [
      { icon: 'Coins', text: '少額の積立や、貯金箱をはじめる' },
      { icon: 'BookOpen', text: '気になっていた本の、一頁目を開く' },
      { icon: 'HeartHandshake', text: '「ありがとう」を、いつもより一つ多く' },
    ],
  },
  newmoon: {
    title: '余白をつくる日',
    eyebrow: '月が姿を隠すとき',
    insight: ['月が見えない夜は、', '心に余白をつくる合図。'],
    meaning:
      '月が光を隠し、次の満ちに向けて静かに力を蓄える新月。不要なものを手放し、新しい意図をそっと置くのにふさわしい時間です。',
    suggestions: [
      { icon: 'PenLine', text: 'この月に叶えたいことを、三つだけ書く' },
      { icon: 'Archive', text: '引き出しを一つ、空っぽにしてみる' },
      { icon: 'MoonStar', text: '夜は少し早めに、灯りを落とす' },
    ],
  },
  fullmoon: {
    title: '満ちて、ほどく日',
    eyebrow: '光が満ちきる夜',
    insight: ['満ちた光のなかで、', 'がんばった自分をねぎらう。'],
    meaning:
      '月が満ちきる満月は、これまでの歩みが形になるとき。同時に、張りつめていたものをゆるめ、感謝とともに手放す節目でもあります。',
    suggestions: [
      { icon: 'Sparkles', text: 'この半月で叶ったことを、ふり返る' },
      { icon: 'Moon', text: '窓辺で、月の光を五分だけ浴びる' },
      { icon: 'Coffee', text: '温かいお茶で、身体をゆっくりほどく' },
    ],
  },
  daian: {
    title: '穏やかに進む日',
    eyebrow: '六曜でいちばんの吉',
    insight: ['流れは穏やか。', '迷っていたことに、そっと手を伸ばす。'],
    meaning:
      '六曜で最も吉とされる大安。何をするにも差し障りがなく、一日を通して穏やかな流れに乗りやすいとされます。',
    suggestions: [
      { icon: 'Send', text: '先延ばしにしていた連絡を、一通だけ' },
      { icon: 'UtensilsCrossed', text: '大切な人と、ゆっくり食卓を囲む' },
      { icon: 'Footprints', text: 'いつもと違う道を、少し遠回りして歩く' },
    ],
  },
  tora: {
    title: '巡りを迎える日',
    eyebrow: '千里を行き、千里を還る',
    insight: ['出ていったものは、', '形を変えて還ってくる。'],
    meaning:
      '寅の日は「千里を行き千里を帰る」虎にちなみ、送り出したものが戻ってくるとされる日。旅立ちや、お金にまつわる始まりに向いています。',
    suggestions: [
      { icon: 'Wallet', text: '財布の中を整え、レシートを手放す' },
      { icon: 'MapPin', text: '行ってみたかった場所へ、出かける' },
      { icon: 'Gift', text: '誰かのために、小さな贈りものを選ぶ' },
    ],
  },
  mi: {
    title: '才を磨く日',
    eyebrow: '弁財天の縁日',
    insight: ['手を動かすほどに、', '内なる音色が澄んでいく。'],
    meaning:
      '巳の日は、芸事と財の神・弁財天の縁日。学びや表現に打ち込むこと、お金を丁寧に扱うことに良いとされます。',
    suggestions: [
      { icon: 'Music', text: '楽器や絵筆、好きな手仕事に触れる' },
      { icon: 'Wallet', text: '財布を拭き、お札の向きをそろえる' },
      { icon: 'GraduationCap', text: '学びたいことを、一つだけ調べる' },
    ],
  },
  sekki: {
    title: '季節が移ろう日',
    eyebrow: '二十四節気の節目',
    insight: ['季節の扉が、ひとつ開く。', '窓をあけて、新しい空気を迎える。'],
    meaning:
      '一年を二十四に分けた節気が切り替わる日。暮らしのリズムを季節に合わせて、少しだけ調律し直すのに良いタイミングです。',
    suggestions: [
      { icon: 'Wind', text: '窓をあけて、部屋の空気を入れ替える' },
      { icon: 'Leaf', text: '旬の食材を、一つ食卓に迎える' },
      { icon: 'Shirt', text: 'クローゼットを、季節に合わせて整える' },
    ],
  },
  ordinary: {
    title: '整える日',
    eyebrow: '何もない日の、豊かさ',
    insight: ['何もない日こそ、', '暮らしの輪郭がよく見える。'],
    meaning:
      '特別な暦のしるしがない日は、日々の土台をつくる日。大きな決断よりも、小さな習慣を丁寧に重ねることに向いています。',
    suggestions: [
      { icon: 'Droplets', text: 'いつもより一杯多く、白湯を飲む' },
      { icon: 'LayoutGrid', text: '五分だけ、机の上を整える' },
      { icon: 'NotebookPen', text: '眠る前に、今日の「よかった」を一つ' },
    ],
  },
};

// 習慣の初期データ（上から3つが Today の「今日の整え習慣」）
export const INITIAL_HABITS = [
  { id: 'sayu', icon: 'Droplets', title: '白湯を一杯', sub: '目覚めの身体に、ぬくもりを', time: '朝', streak: 12, seed: 11 },
  { id: 'genkan', icon: 'Wind', title: '玄関を整える', sub: '気の通り道に、余白をつくる', time: '朝', streak: 5, seed: 23 },
  { id: 'kansha', icon: 'Feather', title: '感謝をひとこと', sub: '眠る前に、今日のよかったを書く', time: '夜', streak: 21, seed: 37 },
  { id: 'kokyu', icon: 'Leaf', title: '深呼吸を三回', sub: '窓をあけて、季節の匂いを吸う', time: '昼', streak: 8, seed: 51 },
  { id: 'tsuki', icon: 'Moon', title: '月を見上げる', sub: '夜空に、今日の月を探す', time: '夜', streak: 3, seed: 67 },
];

// 習慣追加モーダルのアイコン候補
export const ICON_CHOICES = ['Droplets', 'Wind', 'Feather', 'Leaf', 'Moon', 'Sun', 'Flower2', 'BookOpen', 'Footprints', 'Coffee', 'Bath', 'Sprout'];

// 習慣追加モーダルのおすすめ候補
export const HABIT_SUGGESTIONS = [
  { title: '朝日を浴びる', sub: '五分だけ、東の窓辺で', icon: 'Sun', time: '朝' },
  { title: '一輪の花を飾る', sub: '暮らしに、季節をひとさじ', icon: 'Flower2', time: '昼' },
  { title: '湯船につかる', sub: '一日の澱を、湯にほどく', icon: 'Bath', time: '夜' },
  { title: '十分だけ歩く', sub: '足裏で、地面を感じながら', icon: 'Footprints', time: '昼' },
];

// 決定的な疑似乱数（モックの履歴を毎回同じ見た目にするため）
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 習慣ごとの過去の達成履歴（今日を除く過去 days 日）
export function buildHistory(habit, days = 84) {
  const rnd = seeded(habit.seed * 97 + 7);
  const arr = [];
  for (let i = days; i >= 1; i--) {
    const recent = i <= habit.streak;
    const base = 0.28 + (1 - i / days) * 0.42; // 最近ほど続いている
    arr.push(recent ? true : rnd() < base);
  }
  return arr; // index 0 = 最も古い日, 最後 = 昨日
}

export const RITUAL_NOTES = [
  '続けることより、戻ってくることを大切に。',
  '満ち欠けのように、波があっていい。',
  '小さな整えが、静かに積もっていく。',
];
