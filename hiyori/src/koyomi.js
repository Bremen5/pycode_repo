// ─────────────────────────────────────────────────────────────
//  暦エンジン（モックアップ用の軽量実装）
//  ・日の干支：2000/1/1 = 戊午 を基準に算出
//  ・月齢    ：2026/12/9 09:52 JST の新月を基準に平均朔望月で算出
//  ・六曜    ：旧暦（月＋日）÷6 の剰余
//  ・一粒万倍日／天赦日：節月（二十四節気の「節」）と日の十二支から算出
//  ※ 節気・中気の日付は近年の平均値を使った近似です
// ─────────────────────────────────────────────────────────────

export const STEMS = '甲乙丙丁戊己庚辛壬癸';
export const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
export const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'];
export const WEEKDAYS_EN = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
export const MONTHS_EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

const DAY_MS = 86400000;
const JST = 9 * 3600000;
const SYNODIC = 29.530588853;
const SYN_MS = SYNODIC * DAY_MS;
const NEW_MOON_ANCHOR = Date.UTC(2026, 11, 9, 0, 52); // 2026-12-09 09:52 JST

const ROKUYO = ['大安', '赤口', '先勝', '友引', '先負', '仏滅'];
export const ROKUYO_NOTE = {
  大安: '一日を通して穏やか',
  赤口: '正午のみ吉',
  先勝: '午前が吉',
  友引: '朝夕が吉',
  先負: '午後が吉',
  仏滅: '静かに過ごす日',
};

// 二十四節気（月は0始まり）
export const SEKKI = [
  { name: '小寒', kana: 'しょうかん', m: 0, d: 5, line: '寒の入り。空気がいっそう澄みわたる', en: 'Lesser Cold' },
  { name: '大寒', kana: 'だいかん', m: 0, d: 20, line: '一年で最も冷える頃。春は土の下で支度をはじめる', en: 'Greater Cold' },
  { name: '立春', kana: 'りっしゅん', m: 1, d: 4, line: '暦の上の春。光が少しずつ柔らかくなる', en: 'Spring Begins' },
  { name: '雨水', kana: 'うすい', m: 1, d: 19, line: '雪が雨へと変わり、大地がうるおいはじめる', en: 'Rain Water' },
  { name: '啓蟄', kana: 'けいちつ', m: 2, d: 5, line: '土の中の生きものが、ゆっくり目を覚ます', en: 'Insects Awaken' },
  { name: '春分', kana: 'しゅんぶん', m: 2, d: 20, line: '昼と夜がちょうど半分ずつ。均衡の日', en: 'Spring Equinox' },
  { name: '清明', kana: 'せいめい', m: 3, d: 5, line: 'すべてのものが清らかに、明るく輝く頃', en: 'Pure Brightness' },
  { name: '穀雨', kana: 'こくう', m: 3, d: 20, line: '穀物をうるおす春の雨が、静かに降る', en: 'Grain Rain' },
  { name: '立夏', kana: 'りっか', m: 4, d: 5, line: '若葉が風にそよぎ、夏の気配が立ちのぼる', en: 'Summer Begins' },
  { name: '小満', kana: 'しょうまん', m: 4, d: 21, line: '命が満ちはじめ、草木がのびやかに茂る', en: 'Lesser Fullness' },
  { name: '芒種', kana: 'ぼうしゅ', m: 5, d: 6, line: '稲や麦の種を蒔く、実りへの準備のとき', en: 'Grain in Ear' },
  { name: '夏至', kana: 'げし', m: 5, d: 21, line: '一年で最も昼が長い。光をたっぷり浴びる', en: 'Summer Solstice' },
  { name: '小暑', kana: 'しょうしょ', m: 6, d: 7, line: '梅雨が明け、本格的な暑さがはじまる', en: 'Lesser Heat' },
  { name: '大暑', kana: 'たいしょ', m: 6, d: 23, line: '夏の盛り。木陰と水の涼しさがありがたい', en: 'Greater Heat' },
  { name: '立秋', kana: 'りっしゅう', m: 7, d: 7, line: '風のなかに、ひと筋の秋が混じりはじめる', en: 'Autumn Begins' },
  { name: '処暑', kana: 'しょしょ', m: 7, d: 23, line: '暑さがやわらぎ、朝夕に涼がもどる', en: 'End of Heat' },
  { name: '白露', kana: 'はくろ', m: 8, d: 7, line: '草の葉に白い露が宿る、澄んだ朝', en: 'White Dew' },
  { name: '秋分', kana: 'しゅうぶん', m: 8, d: 23, line: '昼と夜が再び等しくなる。実りに感謝する頃', en: 'Autumn Equinox' },
  { name: '寒露', kana: 'かんろ', m: 9, d: 8, line: '露が冷たく感じられ、秋が深まっていく', en: 'Cold Dew' },
  { name: '霜降', kana: 'そうこう', m: 9, d: 23, line: '朝の空気に霜の気配。木々が色づく', en: "Frost's Descent" },
  { name: '立冬', kana: 'りっとう', m: 10, d: 7, line: '冬の入り口。陽だまりが恋しくなる', en: 'Winter Begins' },
  { name: '小雪', kana: 'しょうせつ', m: 10, d: 22, line: '遠くの山に初雪。冬支度をはじめる頃', en: 'Lesser Snow' },
  { name: '大雪', kana: 'たいせつ', m: 11, d: 7, line: '山は雪に覆われ、動物たちは冬ごもりへ', en: 'Greater Snow' },
  { name: '冬至', kana: 'とうじ', m: 11, d: 22, line: '一年で最も夜が長い日。ここから光が還ってくる', en: 'Winter Solstice' },
];

// 節（偶数インデックス）→ 節月の十二支
const SETSU_BRANCH = { 小寒: '丑', 立春: '寅', 啓蟄: '卯', 清明: '辰', 立夏: '巳', 芒種: '午', 小暑: '未', 立秋: '申', 白露: '酉', 寒露: '戌', 立冬: '亥', 大雪: '子' };

// 中気 → 旧暦の月
const CHUKI_MONTH = { 雨水: 1, 春分: 2, 穀雨: 3, 小満: 4, 夏至: 5, 大暑: 6, 処暑: 7, 秋分: 8, 霜降: 9, 小雪: 10, 冬至: 11, 大寒: 12 };

// 節月ごとの一粒万倍日となる十二支
const ICHIRYU = { 寅: '丑午', 卯: '酉寅', 辰: '子卯', 巳: '卯辰', 午: '巳午', 未: '酉午', 申: '子未', 酉: '卯申', 戌: '酉午', 亥: '酉戌', 子: '亥子', 丑: '卯子' };

// 季節ごとの天赦日（六十干支のインデックス）
const TENSHA = { 寅: 14, 卯: 14, 辰: 14, 巳: 30, 午: 30, 未: 30, 申: 44, 酉: 44, 戌: 44, 亥: 0, 子: 0, 丑: 0 };

// ─── 基本ユーティリティ ───
const dayNo = (y, m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(2000, 0, 1)) / DAY_MS);
export const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function kanshi(date) {
  const i = (((54 + dayNo(date.getFullYear(), date.getMonth(), date.getDate())) % 60) + 60) % 60;
  return { index: i, stem: STEMS[i % 10], branch: BRANCHES[i % 12], label: STEMS[i % 10] + BRANCHES[i % 12] };
}

// JSTの暦日（ローカル表記の年月日）をUTCミリ秒の範囲へ
const jstDayStart = (y, m, d) => Date.UTC(y, m, d) - JST;
const jstDateOf = (ms) => {
  const t = new Date(ms + JST);
  return new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
};

// ─── 月 ───
export function moonAge(date) {
  const noon = jstDayStart(date.getFullYear(), date.getMonth(), date.getDate()) + DAY_MS / 2;
  return ((((noon - NEW_MOON_ANCHOR) / DAY_MS) % SYNODIC) + SYNODIC) % SYNODIC;
}

function phaseEventOn(date, offsetDays) {
  const start = jstDayStart(date.getFullYear(), date.getMonth(), date.getDate());
  const base = NEW_MOON_ANCHOR + offsetDays * DAY_MS;
  const k = Math.ceil((start - base) / SYN_MS);
  const t = base + k * SYN_MS;
  return t >= start && t < start + DAY_MS;
}
export const isNewMoon = (d) => phaseEventOn(d, 0);
export const isFullMoon = (d) => phaseEventOn(d, SYNODIC / 2);
export const isFirstQuarter = (d) => phaseEventOn(d, SYNODIC / 4);
export const isLastQuarter = (d) => phaseEventOn(d, (SYNODIC * 3) / 4);

export function moonPhaseName(age) {
  if (age < 1.5) return { ja: '新月', en: 'New Moon' };
  if (age > 27.6) return { ja: '晦の月', en: 'Dark Moon' };
  if (age < 6.4) return { ja: '三日月', en: 'Waxing Crescent' };
  if (age < 8.6) return { ja: '上弦の月', en: 'First Quarter' };
  if (age < 13.8) return { ja: '十三夜', en: 'Waxing Gibbous' };
  if (age < 15.8) return { ja: '満月', en: 'Full Moon' };
  if (age < 21.1) return { ja: '寝待月', en: 'Waning Gibbous' };
  if (age < 23.3) return { ja: '下弦の月', en: 'Last Quarter' };
  return { ja: '有明月', en: 'Waning Crescent' };
}

// ─── 節気 ───
function sekkiDate(idx, year) {
  return new Date(year, SEKKI[idx].m, SEKKI[idx].d);
}
export function sekkiStartingOn(date) {
  const i = SEKKI.findIndex((s) => s.m === date.getMonth() && s.d === date.getDate());
  return i >= 0 ? SEKKI[i] : null;
}
export function currentSekki(date) {
  let best = null;
  for (const y of [date.getFullYear() - 1, date.getFullYear()]) {
    SEKKI.forEach((s, i) => {
      const sd = sekkiDate(i, y);
      if (sd <= date && (!best || sd > best.date)) best = { ...s, index: i, date: sd };
    });
  }
  const nextIdx = (best.index + 1) % 24;
  const nextYear = nextIdx === 0 ? best.date.getFullYear() + 1 : best.date.getFullYear();
  return { ...best, next: { ...SEKKI[nextIdx], date: sekkiDate(nextIdx, nextYear) } };
}
function setsuBranch(date) {
  let best = null;
  for (const y of [date.getFullYear() - 1, date.getFullYear()]) {
    SEKKI.forEach((s, i) => {
      if (i % 2 !== 0) return;
      const sd = sekkiDate(i, y);
      if (sd <= date && (!best || sd > best.date)) best = { name: s.name, date: sd };
    });
  }
  return SETSU_BRANCH[best.name];
}

// ─── 旧暦（閏月は前月扱いの簡易版） ───
export function lunarDate(date, depth = 0) {
  const dayEnd = jstDayStart(date.getFullYear(), date.getMonth(), date.getDate()) + DAY_MS;
  const n = Math.floor((dayEnd - NEW_MOON_ANCHOR) / SYN_MS);
  const nm = jstDateOf(NEW_MOON_ANCHOR + n * SYN_MS);
  const nextNm = jstDateOf(NEW_MOON_ANCHOR + (n + 1) * SYN_MS);
  const day = Math.round((date - nm) / DAY_MS) + 1;
  let month = null;
  for (const y of [nm.getFullYear(), nm.getFullYear() + 1]) {
    for (const [name, mon] of Object.entries(CHUKI_MONTH)) {
      const s = SEKKI.find((x) => x.name === name);
      const cd = new Date(y, s.m, s.d);
      if (cd >= nm && cd < nextNm) month = mon;
    }
  }
  if (month === null) month = depth < 2 ? lunarDate(addDays(nm, -1), depth + 1).month : 1;
  return { month, day };
}

export function rokuyo(date) {
  const { month, day } = lunarDate(date);
  return ROKUYO[(month + day) % 6];
}

// ─── 一日の暦情報 ───
export function getDayInfo(date) {
  const ks = kanshi(date);
  const mb = setsuBranch(date);
  const ichiryu = ICHIRYU[mb].includes(ks.branch);
  const tensha = TENSHA[mb] === ks.index;
  const newMoon = isNewMoon(date);
  const fullMoon = isFullMoon(date);
  const ry = rokuyo(date);
  const age = moonAge(date);
  const sekkiStart = sekkiStartingOn(date);
  const tora = ks.branch === '寅';
  const mi = ks.branch === '巳';

  const tags = [];
  if (tensha) tags.push({ key: 'tensha', label: '天赦日', tone: 'gold' });
  if (ichiryu) tags.push({ key: 'ichiryu', label: '一粒万倍日', tone: 'gold' });
  if (newMoon) tags.push({ key: 'newmoon', label: '新月', tone: 'moon' });
  if (fullMoon) tags.push({ key: 'fullmoon', label: '満月', tone: 'moon' });
  if (ry === '大安') tags.push({ key: 'daian', label: '大安', tone: 'sage' });
  if (tora) tags.push({ key: 'tora', label: '寅の日', tone: 'sage' });
  if (mi) tags.push({ key: 'mi', label: ks.label === '己巳' ? '己巳の日' : '巳の日', tone: 'sage' });
  if (sekkiStart) tags.push({ key: 'sekki', label: sekkiStart.name, tone: 'sage' });

  const order = ['tensha', 'ichiryu', 'newmoon', 'fullmoon', 'daian', 'tora', 'mi', 'sekki'];
  const primary = order.find((k) => tags.some((t) => t.key === k)) || 'ordinary';
  const score = (tensha ? 3 : 0) + (ichiryu ? 2 : 0) + (newMoon || fullMoon ? 1.5 : 0) + (ry === '大安' ? 1 : 0) + (tora || mi ? 0.5 : 0);

  return {
    date, kanshi: ks, rokuyo: ry, moonAge: age, moonPhase: moonPhaseName(age),
    newMoon, fullMoon, ichiryu, tensha, tora, mi, sekkiStart,
    sekki: currentSekki(date), lunar: lunarDate(date),
    tags, primary, score,
  };
}

export function findNextAuspicious(from, days = 60) {
  for (let i = 1; i <= days; i++) {
    const d = addDays(from, i);
    const info = getDayInfo(d);
    if (info.tensha || info.ichiryu || info.newMoon || info.fullMoon) return info;
  }
  return null;
}
