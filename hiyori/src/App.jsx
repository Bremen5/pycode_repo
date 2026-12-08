import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sun, CalendarDays, Waves, Moon, MoonStar, Sparkles, Sprout, Wallet, Feather, Coins, BookOpen,
  HeartHandshake, PenLine, Archive, Coffee, Send, UtensilsCrossed, Footprints, MapPin, Gift, Music,
  GraduationCap, Wind, Leaf, Shirt, Droplets, LayoutGrid, NotebookPen, Flower2, Bath, Check, Plus, X,
  ChevronLeft, ChevronRight, Bell, BellRing, Signal, Wifi, BatteryFull, ArrowUpRight, Flame,
} from 'lucide-react';
import {
  getDayInfo, findNextAuspicious, addDays, sameDay, dateKey, isNewMoon, isFullMoon,
  WEEKDAYS_JA, WEEKDAYS_EN, MONTHS_EN, ROKUYO_NOTE,
} from './koyomi.js';
import { THEMES, INITIAL_HABITS, ICON_CHOICES, HABIT_SUGGESTIONS, buildHistory, RITUAL_NOTES } from './data.js';

const ICONS = {
  Sun, Moon, MoonStar, Sparkles, Sprout, Wallet, Feather, Coins, BookOpen, HeartHandshake, PenLine, Archive,
  Coffee, Send, UtensilsCrossed, Footprints, MapPin, Gift, Music, GraduationCap, Wind, Leaf, Shirt, Droplets,
  LayoutGrid, NotebookPen, Flower2, Bath,
};
const Icon = ({ name, ...p }) => {
  const C = ICONS[name] || Sparkles;
  return <C {...p} />;
};

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const fmtJa = (d) => `${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS_JA[d.getDay()]}）`;
const cx = (...c) => c.filter(Boolean).join(' ');

function statusLabel(info) {
  const parts = info.tags.filter((t) => t.key !== 'sekki').map((t) => t.label).slice(0, 2);
  if (parts.length < 2 && !parts.includes(info.rokuyo)) parts.push(info.rokuyo);
  if (parts.length < 2) parts.push(info.sekki.name);
  return parts;
}

// ═════════════════════════════════════════════════════════════
//  App
// ═════════════════════════════════════════════════════════════
export default function App() {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [tab, setTab] = useState('today');
  const [habits, setHabits] = useState(INITIAL_HABITS);
  const [history, setHistory] = useState(() =>
    Object.fromEntries(INITIAL_HABITS.map((h) => [h.id, buildHistory(h)])),
  );
  const [done, setDone] = useState(() => new Set(['sayu']));
  const [selected, setSelected] = useState(today);
  const [viewMonth, setViewMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [reminders, setReminders] = useState(() => new Set());
  const [showAdd, setShowAdd] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();

  const notify = (msg) => {
    clearTimeout(toastTimer.current);
    setToast({ msg, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  };

  const toggleHabit = (id) =>
    setDone((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const addHabit = (h) => {
    const id = `h${Date.now()}`;
    setHabits((p) => [...p, { ...h, id, streak: 0, seed: 0, isNew: true }]);
    setHistory((p) => ({ ...p, [id]: null }));
    setShowAdd(false);
    notify(`「${h.title}」を習慣に迎えました`);
  };

  const jumpToDate = (d) => {
    setSelected(d);
    setViewMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setTab('calendar');
  };

  const toggleReminder = (d) => {
    const k = dateKey(d);
    setReminders((prev) => {
      const next = new Set(prev);
      if (next.has(k)) {
        next.delete(k);
        notify('リマインドを外しました');
      } else {
        next.add(k);
        notify(`${d.getMonth() + 1}月${d.getDate()}日の朝に、そっとお知らせします`);
      }
      return next;
    });
  };

  return (
    <Stage>
      <Phone>
        <div className="absolute inset-0 overflow-y-auto no-scrollbar" key={tab}>
          <div className="pt-[58px] pb-[120px] animate-screenIn">
            {tab === 'today' && (
              <TodayScreen today={today} habits={habits.slice(0, 3)} done={done} onToggle={toggleHabit} onJump={jumpToDate} />
            )}
            {tab === 'calendar' && (
              <CalendarScreen
                today={today} selected={selected} setSelected={setSelected}
                viewMonth={viewMonth} setViewMonth={setViewMonth}
                reminders={reminders} onRemind={toggleReminder}
              />
            )}
            {tab === 'rituals' && (
              <RitualsScreen
                today={today} habits={habits} history={history} done={done}
                onToggle={toggleHabit} onAdd={() => setShowAdd(true)}
              />
            )}
          </div>
        </div>

        {toast && (
          <div key={toast.id} className="absolute inset-x-0 bottom-[104px] z-40 flex justify-center px-6 animate-sheetIn">
            <div className="flex items-center gap-2 whitespace-nowrap rounded-full bg-sumi/90 px-4 py-2.5 text-[12px] text-washi shadow-float backdrop-blur-xl">
              <Sparkles size={13} className="text-gold-soft" strokeWidth={1.6} />
              {toast.msg}
            </div>
          </div>
        )}

        <TabBar tab={tab} setTab={setTab} />
        {showAdd && <AddHabitSheet onClose={() => setShowAdd(false)} onAdd={addHabit} />}
      </Phone>
    </Stage>
  );
}

// ═════════════════════════════════════════════════════════════
//  Stage & Device
// ═════════════════════════════════════════════════════════════
function Stage({ children }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerHeight - 40) / 868, (window.innerWidth - 24) / 414));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return (
    <div className="relative min-h-full w-full overflow-hidden flex items-center justify-center font-sans">
      <div className="pointer-events-none absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-amber-mist/50 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[560px] w-[560px] rounded-full bg-sage-mist/60 blur-[120px]" />
      <div className="pointer-events-none absolute left-10 bottom-10 hidden lg:block">
        <p className="font-display text-[44px] italic leading-none text-sumi/80">Hiyori</p>
        <p className="mt-3 font-serif text-[13px] tracking-[0.3em] text-sumi/50">暦と、整える習慣</p>
      </div>
      <div className="pointer-events-none absolute right-10 bottom-10 hidden lg:block text-right text-[11px] tracking-[0.18em] text-sumi/40">
        INTERACTIVE MOCKUP · iOS / ANDROID
      </div>
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'center' }} className="py-5">
        {children}
      </div>
    </div>
  );
}

function Phone({ children }) {
  return (
    <div className="relative rounded-[64px] bg-[#0E0E10] p-[12px] shadow-phone ring-1 ring-black/40">
      <div className="absolute inset-[3px] rounded-[61px] ring-1 ring-white/10 pointer-events-none" />
      {/* side buttons */}
      <div className="absolute -left-[3px] top-[150px] h-[32px] w-[3px] rounded-l bg-[#1a1a1c]" />
      <div className="absolute -left-[3px] top-[200px] h-[60px] w-[3px] rounded-l bg-[#1a1a1c]" />
      <div className="absolute -left-[3px] top-[272px] h-[60px] w-[3px] rounded-l bg-[#1a1a1c]" />
      <div className="absolute -right-[3px] top-[220px] h-[96px] w-[3px] rounded-r bg-[#1a1a1c]" />

      <div className="washi-grain relative h-[844px] w-[390px] overflow-hidden rounded-[52px] bg-washi">
        <StatusBar />
        <div className="absolute left-1/2 top-[11px] z-50 h-[37px] w-[126px] -translate-x-1/2 rounded-full bg-black" />
        <div className="relative z-10 h-full">{children}</div>
        <div className="absolute bottom-[8px] left-1/2 z-50 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-sumi" />
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="absolute inset-x-0 top-0 z-40 flex h-[54px] items-center justify-between px-[34px] pt-[6px] text-sumi">
      <div className="absolute inset-0 bg-gradient-to-b from-washi via-washi/95 to-washi/0" />
      <span className="relative text-[16px] font-semibold tabular tracking-tight">9:41</span>
      <div className="relative flex items-center gap-[6px]">
        <Signal size={16} strokeWidth={2.4} />
        <Wifi size={16} strokeWidth={2.4} />
        <BatteryFull size={24} strokeWidth={1.8} />
      </div>
    </div>
  );
}

function TabBar({ tab, setTab }) {
  const items = [
    { id: 'today', label: 'Today', ja: '今日', Icon: Sun },
    { id: 'calendar', label: 'Calendar', ja: '暦', Icon: CalendarDays },
    { id: 'rituals', label: 'Rituals', ja: '習慣', Icon: Waves },
  ];
  return (
    <div className="absolute inset-x-0 bottom-0 z-30">
      <div className="mx-4 mb-[26px] flex h-[64px] items-center justify-around rounded-[28px] border border-black/[0.06] bg-white/60 shadow-card backdrop-blur-2xl">
        {items.map(({ id, label, ja, Icon: I }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className="group relative flex w-[96px] flex-col items-center gap-[3px] py-2 outline-none"
              aria-label={ja}
            >
              <span className={cx('absolute inset-x-3 inset-y-1 rounded-[20px] transition-all duration-500 ease-silk', active ? 'bg-sumi/[0.05] scale-100' : 'scale-75 opacity-0')} />
              <I size={20} strokeWidth={active ? 1.8 : 1.5} className={cx('relative transition-all duration-500 ease-spring', active ? 'text-sumi -translate-y-[1px]' : 'text-sumi/35 group-active:scale-90')} />
              <span className={cx('relative text-[10px] tracking-[0.08em] transition-colors duration-300', active ? 'text-sumi font-medium' : 'text-sumi/35')}>{label}</span>
              <span className={cx('absolute -bottom-[2px] h-[3px] w-[3px] rounded-full bg-gold transition-all duration-500 ease-spring', active ? 'opacity-100 scale-100' : 'opacity-0 scale-0')} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
//  Shared visuals
// ═════════════════════════════════════════════════════════════
function MoonGlyph({ age, size = 120, glow = true }) {
  const r = size / 2 - 2;
  const c = size / 2;
  const p = age / 29.530588853;
  const rx = Math.abs(Math.cos(2 * Math.PI * p)) * r;
  const waxing = p < 0.5;
  const crescent = p < 0.25 || p > 0.75;
  let lit;
  if (waxing) lit = `M ${c} ${c - r} A ${r} ${r} 0 0 1 ${c} ${c + r} A ${rx} ${r} 0 0 ${crescent ? 0 : 1} ${c} ${c - r} Z`;
  else lit = `M ${c} ${c - r} A ${r} ${r} 0 0 0 ${c} ${c + r} A ${rx} ${r} 0 0 ${crescent ? 1 : 0} ${c} ${c - r} Z`;
  const nearNew = age < 1.2 || age > 28.3;
  const id = `m${size}`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
      <defs>
        <radialGradient id={`${id}-lit`} cx="38%" cy="34%" r="75%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="55%" stopColor="#F4EAD3" />
          <stop offset="100%" stopColor="#DCC596" />
        </radialGradient>
        <radialGradient id={`${id}-dark`} cx="40%" cy="35%" r="80%">
          <stop offset="0%" stopColor="#3A3833" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#1C1C1E" stopOpacity="0.16" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={size / 14} />
        </filter>
      </defs>
      {glow && <circle cx={c} cy={c} r={r * 0.95} fill="#FFF6E2" opacity={nearNew ? 0.35 : 0.8} filter={`url(#${id}-glow)`} />}
      <circle cx={c} cy={c} r={r} fill={`url(#${id}-dark)`} />
      <circle cx={c} cy={c} r={r} fill="none" stroke="#FFFFFF" strokeOpacity={nearNew ? 0.9 : 0.35} strokeWidth="1" />
      {!nearNew && <path d={lit} fill={`url(#${id}-lit)`} />}
      {!nearNew && (
        <g opacity="0.08" fill="#8B7444">
          <circle cx={c - r * 0.25} cy={c - r * 0.2} r={r * 0.12} />
          <circle cx={c + r * 0.3} cy={c + r * 0.25} r={r * 0.08} />
          <circle cx={c + r * 0.05} cy={c + r * 0.45} r={r * 0.06} />
        </g>
      )}
    </svg>
  );
}

function ProgressRing({ value, total, size = 52 }) {
  const stroke = 3;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DCC596" />
            <stop offset="100%" stopColor="#A8853F" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(28,28,30,0.07)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ring)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[13px] font-medium tabular text-sumi">
          {value}
          <span className="text-sumi/35">/{total}</span>
        </span>
      </div>
    </div>
  );
}

const Card = ({ className, children, ...p }) => (
  <div className={cx('rounded-[28px] border border-black/[0.06] bg-white/55 shadow-card backdrop-blur-xl', className)} {...p}>
    {children}
  </div>
);

const Eyebrow = ({ children, className }) => (
  <p className={cx('text-[10.5px] font-medium uppercase tracking-[0.22em] text-sumi/40', className)}>{children}</p>
);

function Tag({ tag, inverted }) {
  const tone = {
    gold: inverted ? 'border-gold/50 text-gold-soft' : 'border-gold/40 bg-gold/[0.08] text-gold-deep',
    moon: inverted ? 'border-white/30 text-white/80' : 'border-sumi/15 bg-sumi/[0.04] text-sumi/75',
    sage: inverted ? 'border-sage-mist/50 text-sage-mist' : 'border-sage/40 bg-sage/[0.10] text-sage-deep',
  }[tag.tone];
  return <span className={cx('inline-flex items-center rounded-full border px-2.5 py-[3px] font-serif text-[11.5px]', tone)}>{tag.label}</span>;
}

// ═════════════════════════════════════════════════════════════
//  Today
// ═════════════════════════════════════════════════════════════
function TodayScreen({ today, habits, done, onToggle, onJump }) {
  const info = useMemo(() => getDayInfo(today), [today]);
  const next = useMemo(() => findNextAuspicious(today), [today]);
  const theme = THEMES[info.primary];
  const status = statusLabel(info);
  const doneCount = habits.filter((h) => done.has(h.id)).length;
  const daysToNext = next ? Math.round((next.date - today) / 86400000) : 0;

  return (
    <div className="px-5">
      {/* Header */}
      <div className="flex items-end justify-between px-1 pt-3">
        <div>
          <Eyebrow>{WEEKDAYS_EN[today.getDay()]} · {MONTHS_EN[today.getMonth()].slice(0, 3)} {String(today.getDate()).padStart(2, '0')}</Eyebrow>
          <h1 className="mt-1.5 font-serif text-[30px] leading-none tracking-tight text-sumi">
            {today.getMonth() + 1}<span className="mx-0.5 text-[18px] text-sumi/50">月</span>{today.getDate()}<span className="ml-0.5 text-[18px] text-sumi/50">日</span>
          </h1>
        </div>
        <div className="text-right">
          <p className="text-[10px] tracking-[0.18em] text-sumi/35">旧暦</p>
          <p className="mt-1 font-serif text-[15px] text-sumi/70 tabular">{info.lunar.month}月{info.lunar.day}日</p>
        </div>
      </div>

      {/* Hero */}
      <div className="relative mt-5 h-[428px] overflow-hidden rounded-[36px] border border-black/[0.06] bg-[#F1EBDF] shadow-card">
        <div className="absolute -left-20 -top-16 h-[300px] w-[300px] rounded-full bg-amber-mist/80 blur-3xl animate-drift" />
        <div className="absolute -bottom-24 -right-16 h-[300px] w-[300px] rounded-full bg-sage-mist/90 blur-3xl animate-drift-rev" />
        <div className="absolute left-1/3 top-1/3 h-[200px] w-[200px] rounded-full bg-[#F7E7C6]/80 blur-3xl animate-breathe-slow" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,255,255,0.65),transparent_55%)]" />

        <div className="relative flex items-center justify-between px-6 pt-5">
          <Eyebrow className="text-sumi/45">Today’s Koyomi</Eyebrow>
          <span className="rounded-full border border-black/[0.06] bg-white/50 px-2.5 py-1 text-[10.5px] tracking-wider text-sumi/55 backdrop-blur">
            {info.kanshi.label} · {info.rokuyo}
          </span>
        </div>

        {/* Moon + breathing aura */}
        <div className="relative mx-auto mt-3 flex h-[200px] w-[200px] items-center justify-center">
          {[0, 2.6, 5.2].map((d, i) => (
            <span
              key={i}
              className="absolute rounded-full border border-white/70 animate-breathe"
              style={{ width: 150 + i * 30, height: 150 + i * 30, animationDelay: `${d}s`, opacity: 0.6 - i * 0.15 }}
            />
          ))}
          <span className="absolute h-[150px] w-[150px] rounded-full bg-white/40 blur-2xl animate-breathe" />
          <div className="relative animate-floaty">
            <MoonGlyph age={info.moonAge} size={112} />
          </div>
        </div>

        <div className="relative px-6 pt-2 text-center">
          <p className="text-[10.5px] tracking-[0.24em] text-gold-deep/80">{theme.eyebrow}</p>
          <h2 className="mt-2 font-serif text-[27px] leading-tight tracking-wide text-sumi">
            {status[0]}
            <span className="mx-2.5 align-[3px] font-sans text-[15px] font-light text-gold">×</span>
            {status[1]}
          </h2>
          <p className="mt-1.5 font-serif text-[13px] text-sumi/55">— {theme.title}</p>
        </div>

        <div className="absolute inset-x-5 bottom-4 flex items-center justify-between rounded-2xl border border-white/60 bg-white/35 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Moon size={13} strokeWidth={1.6} className="text-sumi/50" />
            <span className="text-[11.5px] text-sumi/70">{info.moonPhase.ja}</span>
            <span className="text-[11px] tabular text-sumi/40">月齢 {info.moonAge.toFixed(1)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Leaf size={13} strokeWidth={1.6} className="text-sage-deep" />
            <span className="font-serif text-[12px] text-sumi/70">{info.sekki.name}</span>
            <span className="text-[11px] text-sumi/40">{info.sekki.en}</span>
          </div>
        </div>
      </div>

      {/* Insight */}
      <div className="px-2 pt-8">
        <div className="flex items-center gap-3">
          <span className="h-px w-6 bg-gold/70" />
          <Eyebrow>今日の空気</Eyebrow>
        </div>
        <p className="mt-3 font-serif text-[19.5px] leading-[1.75] tracking-wide text-sumi/90">
          {theme.insight[0]}
          <br />
          {theme.insight[1]}
        </p>
        <p className="mt-3 text-[12px] leading-relaxed text-sumi/45">{info.sekki.line}。</p>
      </div>

      {/* Next sign */}
      {next && (
        <button
          onClick={() => onJump(next.date)}
          className="group mt-6 flex w-full items-center gap-3 rounded-[22px] border border-black/[0.06] bg-white/45 px-4 py-3.5 text-left shadow-card backdrop-blur-xl transition-transform duration-300 ease-spring active:scale-[0.98]"
        >
          <div className="flex h-10 w-10 flex-col items-center justify-center rounded-2xl bg-sumi text-washi">
            <span className="text-[9px] leading-none tracking-wider text-washi/50">{next.date.getMonth() + 1}月</span>
            <span className="mt-0.5 text-[15px] font-medium leading-none tabular">{next.date.getDate()}</span>
          </div>
          <div className="flex-1">
            <p className="text-[10.5px] tracking-[0.16em] text-sumi/40">次のしるし · {daysToNext === 1 ? '明日' : `${daysToNext}日後`}</p>
            <p className="mt-0.5 font-serif text-[14.5px] text-sumi">{statusLabel(next).join(' × ')}</p>
          </div>
          <ArrowUpRight size={17} strokeWidth={1.5} className="text-sumi/35 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      )}

      {/* Habits */}
      <div className="mt-9 flex items-end justify-between px-1">
        <div>
          <Eyebrow>Daily Rituals</Eyebrow>
          <h3 className="mt-1.5 font-serif text-[21px] text-sumi">今日の整え習慣</h3>
        </div>
        <ProgressRing value={doneCount} total={habits.length} />
      </div>

      <div className="mt-4 space-y-2.5">
        {habits.map((h) => (
          <HabitCard key={h.id} habit={h} done={done.has(h.id)} onToggle={() => onToggle(h.id)} />
        ))}
      </div>

      <div className={cx('overflow-hidden transition-all duration-700 ease-silk', doneCount === habits.length ? 'max-h-24 opacity-100 mt-5' : 'max-h-0 opacity-0 mt-0')}>
        <div className="flex items-center justify-center gap-2 font-serif text-[14px] text-gold-deep">
          <Sparkles size={14} strokeWidth={1.5} />
          今日の整えが、静かに満ちました。
        </div>
      </div>
    </div>
  );
}

function HabitCard({ habit, done, onToggle }) {
  const [pulse, setPulse] = useState(0);
  const handle = () => {
    setPulse((p) => p + 1);
    onToggle();
  };
  return (
    <button
      key={pulse}
      onClick={handle}
      className={cx(
        'relative flex w-full items-center gap-3.5 overflow-hidden rounded-[24px] border px-4 py-3.5 text-left backdrop-blur-xl transition-colors duration-500',
        pulse > 0 && 'animate-pop',
        done ? 'border-gold/25 bg-gradient-to-r from-[#F5EDDC]/90 to-[#EEF0E6]/80 shadow-card' : 'border-black/[0.06] bg-white/55 shadow-card',
      )}
    >
      <div className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] transition-all duration-500 ease-spring', done ? 'bg-gold text-white scale-95' : 'bg-washi text-sumi/70')}>
        <Icon name={habit.icon} size={19} strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cx('text-[15px] font-medium transition-colors duration-500', done ? 'text-sumi/60' : 'text-sumi')}>{habit.title}</p>
          <span className="rounded-full bg-sumi/[0.05] px-1.5 py-[1px] text-[10px] text-sumi/45">{habit.time}</span>
        </div>
        <p className="mt-0.5 truncate text-[12px] text-sumi/45">{habit.sub}</p>
      </div>
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
        {pulse > 0 && done && <span className="absolute h-8 w-8 rounded-full bg-gold/40 animate-ripple" />}
        <span className={cx('absolute inset-0 rounded-full border transition-all duration-500 ease-spring', done ? 'scale-100 border-gold bg-gold' : 'scale-90 border-sumi/20 bg-transparent')} />
        <svg width="16" height="16" viewBox="0 0 24 24" className="relative">
          <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={cx('check-draw', done && 'on')} />
        </svg>
      </div>
    </button>
  );
}

// ═════════════════════════════════════════════════════════════
//  Calendar
// ═════════════════════════════════════════════════════════════
function CalendarScreen({ today, selected, setSelected, viewMonth, setViewMonth, reminders, onRemind }) {
  const cells = useMemo(() => {
    const first = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
    const start = addDays(first, -first.getDay());
    const last = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
    const weeks = Math.ceil((first.getDay() + last.getDate()) / 7);
    return Array.from({ length: weeks * 7 }, (_, i) => {
      const d = addDays(start, i);
      return { date: d, info: getDayInfo(d), inMonth: d.getMonth() === viewMonth.getMonth() };
    });
  }, [viewMonth]);

  const signs = cells.filter((c) => c.inMonth && (c.info.tensha || c.info.ichiryu || c.info.newMoon || c.info.fullMoon));
  const shift = (n) => {
    const m = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + n, 1);
    setViewMonth(m);
    if (!(selected.getMonth() === m.getMonth() && selected.getFullYear() === m.getFullYear())) {
      setSelected(sameDay(new Date(today.getFullYear(), today.getMonth(), 1), m) ? today : m);
    }
  };
  const goToday = () => {
    setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(today);
  };

  return (
    <div>
      <div className="px-6 pt-3">
        <div className="flex items-end justify-between">
          <div>
            <Eyebrow>Koyomi</Eyebrow>
            <h1 className="mt-1.5 font-serif text-[30px] leading-none text-sumi">暦と吉日</h1>
          </div>
          <button
            onClick={goToday}
            className={cx('rounded-full border border-black/[0.06] px-3.5 py-1.5 text-[11.5px] transition-all duration-300 active:scale-95', sameDay(selected, today) ? 'bg-white/40 text-sumi/35' : 'bg-sumi text-washi')}
          >
            今日へ
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button onClick={() => shift(-1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.06] bg-white/50 text-sumi/60 transition active:scale-90" aria-label="前の月">
            <ChevronLeft size={17} strokeWidth={1.6} />
          </button>
          <div key={dateKey(viewMonth)} className="text-center animate-fadeIn">
            <p className="font-serif text-[19px] text-sumi">
              <span className="tabular">{viewMonth.getFullYear()}</span>
              <span className="mx-1 text-[13px] text-sumi/40">年</span>
              <span className="tabular">{viewMonth.getMonth() + 1}</span>
              <span className="ml-0.5 text-[13px] text-sumi/40">月</span>
            </p>
            <p className="mt-0.5 text-[10px] tracking-[0.28em] text-sumi/35">{MONTHS_EN[viewMonth.getMonth()]}</p>
          </div>
          <button onClick={() => shift(1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.06] bg-white/50 text-sumi/60 transition active:scale-90" aria-label="次の月">
            <ChevronRight size={17} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      <Card className="mx-4 mt-5 px-2.5 pb-3 pt-3">
        <div className="grid grid-cols-7 pb-1">
          {WEEKDAYS_JA.map((w, i) => (
            <span key={w} className={cx('text-center text-[11px]', i === 0 ? 'text-gold-deep/70' : i === 6 ? 'text-sage-deep/80' : 'text-sumi/35')}>{w}</span>
          ))}
        </div>
        <div key={dateKey(viewMonth)} className="grid grid-cols-7 gap-y-0.5 animate-fadeIn">
          {cells.map(({ date, info, inMonth }) => {
            const isSel = sameDay(date, selected);
            const isToday = sameDay(date, today);
            return (
              <button
                key={dateKey(date)}
                onClick={() => {
                  setSelected(date);
                  if (!inMonth) setViewMonth(new Date(date.getFullYear(), date.getMonth(), 1));
                }}
                className={cx('group relative flex h-[50px] flex-col items-center justify-start pt-[5px] outline-none', !inMonth && 'opacity-25')}
              >
                <span
                  className={cx(
                    'relative flex h-[30px] w-[30px] items-center justify-center rounded-full text-[14px] tabular transition-all duration-500 ease-spring',
                    isSel ? 'bg-sumi text-washi scale-105 shadow-float' : 'group-active:scale-90',
                    !isSel && info.tensha && 'ring-[1.5px] ring-gold ring-offset-[1.5px] ring-offset-transparent',
                    !isSel && isToday && 'font-semibold text-gold-deep',
                    !isSel && !isToday && 'text-sumi/80',
                  )}
                >
                  {date.getDate()}
                  {isSel && info.tensha && <span className="absolute -inset-[3px] rounded-full ring-[1.5px] ring-gold" />}
                </span>
                <span className="mt-[4px] flex h-[5px] items-center gap-[3px]">
                  {info.ichiryu && <span className="h-[4px] w-[4px] rounded-full bg-gold" />}
                  {info.newMoon && <span className="h-[5px] w-[5px] rounded-full bg-sumi/80" />}
                  {info.fullMoon && <span className="h-[5px] w-[5px] rounded-full border border-sumi/60" />}
                  {info.rokuyo === '大安' && <span className="h-[4px] w-[4px] rounded-full bg-sage" />}
                </span>
                {isToday && !isSel && <span className="absolute bottom-[3px] h-px w-3 bg-gold/70" />}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 border-t border-black/[0.05] pt-3 text-[10.5px] text-sumi/50">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full ring-[1.5px] ring-gold" />天赦日</span>
          <span className="flex items-center gap-1.5"><span className="h-[5px] w-[5px] rounded-full bg-gold" />一粒万倍日</span>
          <span className="flex items-center gap-1.5"><span className="h-[6px] w-[6px] rounded-full bg-sumi/80" />新月</span>
          <span className="flex items-center gap-1.5"><span className="h-[6px] w-[6px] rounded-full border border-sumi/60" />満月</span>
          <span className="flex items-center gap-1.5"><span className="h-[5px] w-[5px] rounded-full bg-sage" />大安</span>
        </div>
      </Card>

      {/* This month's signs */}
      <div className="mt-5">
        <div className="flex items-center justify-between px-6">
          <Eyebrow>今月のしるし</Eyebrow>
          <span className="text-[11px] tabular text-sumi/35">{signs.length} days</span>
        </div>
        <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto px-4 pb-1">
          {signs.map(({ date, info }) => {
            const isSel = sameDay(date, selected);
            const main = info.tags.find((t) => ['tensha', 'ichiryu', 'newmoon', 'fullmoon'].includes(t.key));
            return (
              <button
                key={dateKey(date)}
                onClick={() => setSelected(date)}
                className={cx(
                  'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 transition-all duration-300 ease-spring active:scale-95',
                  isSel ? 'border-sumi bg-sumi text-washi' : 'border-black/[0.06] bg-white/55 text-sumi/75',
                )}
              >
                <span className="text-[13px] font-medium tabular">{date.getDate()}</span>
                <span className={cx('text-[10.5px]', isSel ? 'text-washi/50' : 'text-sumi/35')}>{WEEKDAYS_JA[date.getDay()]}</span>
                <span className={cx('font-serif text-[12px]', isSel ? 'text-gold-soft' : main.tone === 'gold' ? 'text-gold-deep' : 'text-sumi/70')}>{main.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <DaySheet date={selected} reminded={reminders.has(dateKey(selected))} onRemind={() => onRemind(selected)} />
    </div>
  );
}

function DaySheet({ date, reminded, onRemind }) {
  const info = useMemo(() => getDayInfo(date), [date]);
  const theme = THEMES[info.primary];
  return (
    <div className="relative mt-6 rounded-t-[36px] border border-b-0 border-black/[0.06] bg-white/70 px-6 pb-8 pt-3 shadow-[0_-12px_40px_-20px_rgba(28,28,30,0.18)] backdrop-blur-2xl">
      <div className="mx-auto h-[5px] w-10 rounded-full bg-sumi/12" style={{ background: 'rgba(28,28,30,0.12)' }} />
      <div key={dateKey(date)} className="animate-sheetIn">
        <div className="mt-5 flex items-start justify-between">
          <div>
            <p className="text-[11px] tracking-[0.12em] text-sumi/40">
              {info.kanshi.label} · {info.rokuyo} · 旧暦 {info.lunar.month}/{info.lunar.day}
            </p>
            <h3 className="mt-1 font-serif text-[22px] text-sumi">{fmtJa(date)}</h3>
          </div>
          <div className="-mr-1 -mt-1">
            <MoonGlyph age={info.moonAge} size={46} glow={false} />
          </div>
        </div>

        {info.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {info.tags.map((t) => <Tag key={t.key} tag={t} />)}
          </div>
        )}

        <div className="mt-5 rounded-[24px] bg-gradient-to-br from-[#F4EBDA] via-[#F3F0E8] to-[#E8EDE0] p-5">
          <p className="text-[10.5px] tracking-[0.24em] text-gold-deep/80">{theme.eyebrow}</p>
          <p className="mt-1.5 font-serif text-[21px] text-sumi">{theme.title}</p>
          <p className="mt-2.5 text-[12.5px] leading-[1.9] text-sumi/65">{theme.meaning}</p>
        </div>

        <div className="mt-6">
          <Eyebrow>おすすめの過ごし方</Eyebrow>
          <ul className="mt-3 space-y-2">
            {theme.suggestions.map((s, i) => (
              <li key={s.text} className="flex items-center gap-3 rounded-[18px] border border-black/[0.05] bg-white/60 px-3.5 py-3 animate-sheetIn" style={{ animationDelay: `${80 + i * 70}ms` }}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-washi text-gold-deep">
                  <Icon name={s.icon} size={15} strokeWidth={1.6} />
                </span>
                <span className="text-[13px] leading-snug text-sumi/80">{s.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="rounded-[18px] border border-black/[0.05] bg-white/50 p-3.5">
            <p className="text-[10px] tracking-[0.18em] text-sumi/35">MOON</p>
            <p className="mt-1 font-serif text-[14px] text-sumi">{info.moonPhase.ja}</p>
            <p className="mt-0.5 text-[11px] tabular text-sumi/45">月齢 {info.moonAge.toFixed(1)}</p>
          </div>
          <div className="rounded-[18px] border border-black/[0.05] bg-white/50 p-3.5">
            <p className="text-[10px] tracking-[0.18em] text-sumi/35">SEASON</p>
            <p className="mt-1 font-serif text-[14px] text-sumi">{info.sekki.name}<span className="ml-1.5 text-[10.5px] text-sumi/40">{info.sekki.kana}</span></p>
            <p className="mt-0.5 text-[11px] text-sumi/45">{ROKUYO_NOTE[info.rokuyo]}</p>
          </div>
        </div>
        <p className="mt-3 px-1 text-[11.5px] leading-relaxed text-sumi/45">{info.sekki.line}。</p>

        <button
          onClick={onRemind}
          className={cx(
            'mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[13.5px] transition-all duration-500 ease-spring active:scale-[0.97]',
            reminded ? 'border border-gold/40 bg-gold/10 text-gold-deep' : 'bg-sumi text-washi',
          )}
        >
          {reminded ? <BellRing size={15} strokeWidth={1.6} /> : <Bell size={15} strokeWidth={1.6} />}
          {reminded ? 'この日の朝にお知らせします' : 'この日をリマインドする'}
        </button>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
//  Rituals
// ═════════════════════════════════════════════════════════════
const RANGES = [
  { id: 14, label: '2週' },
  { id: 30, label: '30日' },
  { id: 84, label: '12週' },
];

function RitualsScreen({ today, habits, history, done, onToggle, onAdd }) {
  const [range, setRange] = useState(30);
  const [picked, setPicked] = useState(null);

  // 日ごとの達成率（i日前）
  const dayStat = (ago) => {
    if (ago === 0) {
      const n = habits.filter((h) => done.has(h.id)).length;
      return { n, total: habits.length };
    }
    let n = 0;
    let total = 0;
    habits.forEach((h) => {
      const hist = history[h.id];
      if (!hist) return;
      total += 1;
      if (hist[hist.length - ago]) n += 1;
    });
    return { n, total };
  };

  const streakOf = (h) => {
    const hist = history[h.id] || [];
    let s = 0;
    for (let i = hist.length - 1; i >= 0 && hist[i]; i--) s++;
    return s + (done.has(h.id) ? 1 : 0);
  };

  const longest = Math.max(0, ...habits.map(streakOf));
  const monthDays = today.getDate();
  let mDone = 0;
  let mTotal = 0;
  for (let a = 0; a < monthDays; a++) {
    const s = dayStat(a);
    mDone += s.n;
    mTotal += s.total;
  }
  const total = habits.reduce((acc, h) => acc + (history[h.id] || []).filter(Boolean).length + (done.has(h.id) ? 1 : 0), 0);
  const note = RITUAL_NOTES[today.getDate() % RITUAL_NOTES.length];

  return (
    <div className="px-5">
      <div className="flex items-end justify-between px-1 pt-3">
        <div>
          <Eyebrow>Rituals</Eyebrow>
          <h1 className="mt-1.5 font-serif text-[30px] leading-none text-sumi">習慣の記録</h1>
        </div>
        <button onClick={onAdd} className="flex h-11 w-11 items-center justify-center rounded-full bg-sumi text-washi shadow-float transition-transform duration-300 ease-spring active:scale-90" aria-label="習慣を追加">
          <Plus size={20} strokeWidth={1.6} />
        </button>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-3 gap-2">
        {[
          { label: '最長の連続', value: longest, unit: '日', Icon: Flame },
          { label: '今月の達成', value: mTotal ? Math.round((mDone / mTotal) * 100) : 0, unit: '%', Icon: Sparkles },
          { label: '整えた回数', value: total, unit: '回', Icon: Sprout },
        ].map(({ label, value, unit, Icon: I }) => (
          <Card key={label} className="rounded-[22px] px-3.5 py-3.5">
            <I size={14} strokeWidth={1.6} className="text-gold-deep" />
            <p className="mt-2.5 text-[24px] font-light leading-none tabular text-sumi">
              {value}
              <span className="ml-0.5 text-[11px] text-sumi/40">{unit}</span>
            </p>
            <p className="mt-1.5 text-[10.5px] text-sumi/45">{label}</p>
          </Card>
        ))}
      </div>

      {/* Wave */}
      <Card className="mt-3 overflow-hidden px-5 pb-4 pt-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-serif text-[17px] text-sumi">整いの波</p>
            <p className="mt-0.5 text-[11px] text-sumi/45">月の満ち欠けと重ねて見る</p>
          </div>
          <div className="flex rounded-full bg-sumi/[0.05] p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.id}
                onClick={() => setRange(r.id)}
                className={cx('whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] transition-all duration-300 ease-silk', range === r.id ? 'bg-white text-sumi shadow-sm' : 'text-sumi/40')}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <WaveChart today={today} range={range} dayStat={dayStat} />
      </Card>

      {/* Heatmap */}
      <Card className="mt-3 px-5 pb-4 pt-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-serif text-[17px] text-sumi">積み重ね</p>
            <p className="mt-0.5 text-[11px] text-sumi/45">過去12週間の、整えた日々</p>
          </div>
          <div className="flex items-center gap-1 pt-1 text-[10px] text-sumi/35">
            少
            {[0.06, 0.28, 0.5, 0.75, 1].map((o) => (
              <span key={o} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: o < 0.1 ? 'rgba(28,28,30,0.06)' : `rgba(197,160,89,${o})` }} />
            ))}
            多
          </div>
        </div>
        <Heatmap today={today} dayStat={dayStat} picked={picked} setPicked={setPicked} />
        <div className="mt-3 h-[34px] rounded-2xl bg-washi/80 px-3.5 py-2 text-[11.5px] text-sumi/60">
          {picked ? (
            <span key={dateKey(picked.date)} className="animate-fadeIn">
              <span className="font-medium text-sumi">{fmtJa(picked.date)}</span>
              <span className="mx-1.5 text-sumi/25">—</span>
              {picked.total ? `${picked.n} / ${picked.total} の習慣を整えました` : 'まだ記録のない日'}
            </span>
          ) : (
            <span className="text-sumi/40">マスをタップすると、その日の記録が見られます</span>
          )}
        </div>
      </Card>

      {/* Habit list */}
      <div className="mt-8 flex items-end justify-between px-1">
        <div>
          <Eyebrow>Your Rituals</Eyebrow>
          <h3 className="mt-1.5 font-serif text-[21px] text-sumi">続けている習慣</h3>
        </div>
        <span className="text-[11px] tabular text-sumi/40">{habits.length} rituals</span>
      </div>
      <div className="mt-4 space-y-2.5">
        {habits.map((h) => (
          <RitualRow key={h.id} habit={h} hist={history[h.id]} done={done.has(h.id)} streak={streakOf(h)} onToggle={() => onToggle(h.id)} />
        ))}
        <button
          onClick={onAdd}
          className="flex w-full items-center justify-center gap-2 rounded-[24px] border border-dashed border-sumi/15 py-4 text-[13px] text-sumi/50 transition-all duration-300 hover:border-gold/50 hover:text-gold-deep active:scale-[0.98]"
        >
          <Plus size={15} strokeWidth={1.6} />
          新しい習慣を迎える
        </button>
      </div>

      <p className="mt-8 text-center font-serif text-[13px] italic text-sumi/40">{note}</p>
    </div>
  );
}

function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const t = 0.18;
    d += ` C ${p1[0] + (p2[0] - p0[0]) * t} ${p1[1] + (p2[1] - p0[1]) * t}, ${p2[0] - (p3[0] - p1[0]) * t} ${p2[1] - (p3[1] - p1[1]) * t}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function WaveChart({ today, range, dayStat }) {
  const W = 310;
  const H = 120;
  const pad = 8;
  const days = Array.from({ length: range }, (_, i) => {
    const ago = range - 1 - i;
    const s = dayStat(ago);
    const d = addDays(today, -ago);
    return { d, v: s.total ? s.n / s.total : 0, nm: isNewMoon(d), fm: isFullMoon(d) };
  });
  // 3日移動平均で「波」らしく
  const smooth = days.map((_, i) => {
    const w = days.slice(Math.max(0, i - 1), i + 2);
    return w.reduce((a, b) => a + b.v, 0) / w.length;
  });
  const pts = smooth.map((v, i) => [pad + (i / (range - 1)) * (W - pad * 2), 14 + (1 - v) * (H - 34)]);
  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length - 1][0]} ${H - 14} L ${pts[0][0]} ${H - 14} Z`;
  const lastPt = pts[pts.length - 1];

  return (
    <div className="mt-4">
      <svg key={range} viewBox={`0 0 ${W} ${H + 16}`} className="w-full animate-fadeIn">
        <defs>
          <linearGradient id="waveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C5A059" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#A9B79B" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#A9B79B" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="waveStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#A9B79B" />
            <stop offset="100%" stopColor="#C5A059" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={pad} x2={W - pad} y1={14 + g * (H - 34)} y2={14 + g * (H - 34)} stroke="rgba(28,28,30,0.05)" strokeDasharray="2 4" />
        ))}
        <path d={area} fill="url(#waveFill)" />
        <path d={line} fill="none" stroke="url(#waveStroke)" strokeWidth="1.8" strokeLinecap="round" style={{ strokeDasharray: 1200, strokeDashoffset: 0, animation: 'none' }} />
        <circle cx={lastPt[0]} cy={lastPt[1]} r="7" fill="#C5A059" opacity="0.2">
          <animate attributeName="r" values="4;9;4" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.35;0.05;0.35" dur="3s" repeatCount="indefinite" />
        </circle>
        <circle cx={lastPt[0]} cy={lastPt[1]} r="3.2" fill="#C5A059" stroke="#fff" strokeWidth="1.5" />
        {days.map((x, i) =>
          x.nm || x.fm ? (
            <g key={i}>
              <line x1={pts[i][0]} x2={pts[i][0]} y1={14} y2={H - 14} stroke="rgba(28,28,30,0.08)" />
              <circle cx={pts[i][0]} cy={H - 4} r="3.2" fill={x.nm ? '#1C1C1E' : '#F7F5F0'} stroke="#1C1C1E" strokeOpacity="0.6" strokeWidth="1" />
            </g>
          ) : null,
        )}
        <text x={pad} y={H + 13} fontSize="9" fill="rgba(28,28,30,0.35)">{days[0].d.getMonth() + 1}/{days[0].d.getDate()}</text>
        <text x={W - pad} y={H + 13} fontSize="9" fill="rgba(28,28,30,0.35)" textAnchor="end">今日</text>
      </svg>
      <div className="mt-1 flex items-center gap-3 text-[10px] text-sumi/40">
        <span className="flex items-center gap-1"><span className="h-[6px] w-[6px] rounded-full bg-sumi/80" />新月</span>
        <span className="flex items-center gap-1"><span className="h-[6px] w-[6px] rounded-full border border-sumi/60" />満月</span>
      </div>
    </div>
  );
}

function Heatmap({ today, dayStat, picked, setPicked }) {
  const weeks = 12;
  const end = addDays(today, 6 - today.getDay()); // 今週の土曜
  const start = addDays(end, -(weeks * 7 - 1));
  const cols = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      const ago = Math.round((today - date) / 86400000);
      if (ago < 0) return { date, future: true };
      const s = dayStat(ago);
      return { date, ...s, ratio: s.total ? s.n / s.total : 0 };
    }),
  );
  return (
    <div className="mt-4 flex gap-[4px]">
      <div className="mr-1 flex flex-col gap-[4px] pt-[16px] text-[9px] leading-[18px] text-sumi/30">
        {WEEKDAYS_JA.map((w, i) => <span key={w} className="h-[18px]">{i % 2 === 1 ? w : ''}</span>)}
      </div>
      {cols.map((col, w) => (
        <div key={w} className="flex flex-col gap-[4px]">
          <span className="h-[12px] text-[9px] text-sumi/35">{col[0].date.getDate() <= 7 ? `${col[0].date.getMonth() + 1}月` : ''}</span>
          {col.map((c) => {
            const isPicked = picked && sameDay(picked.date, c.date);
            const isToday = sameDay(c.date, today);
            if (c.future) return <span key={dateKey(c.date)} className="h-[18px] w-[18px] rounded-[5px] border border-dashed border-sumi/[0.08]" />;
            const bg = c.ratio === 0 ? 'rgba(28,28,30,0.06)' : `rgba(197,160,89,${0.12 + Math.pow(c.ratio, 1.6) * 0.88})`;
            return (
              <button
                key={dateKey(c.date)}
                onClick={() => setPicked(c)}
                className={cx('h-[18px] w-[18px] rounded-[5px] transition-all duration-300 ease-spring hover:scale-110 active:scale-90', isPicked && 'ring-[1.5px] ring-sumi ring-offset-1 ring-offset-white', isToday && !isPicked && 'ring-1 ring-gold-deep ring-offset-1 ring-offset-white')}
                style={{ background: bg }}
                aria-label={fmtJa(c.date)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function RitualRow({ habit, hist, done, streak, onToggle }) {
  const [pulse, setPulse] = useState(0);
  const last7 = [...(hist ? hist.slice(-6) : Array(6).fill(null)), done];
  return (
    <button
      key={pulse}
      onClick={() => {
        setPulse((p) => p + 1);
        onToggle();
      }}
      className={cx('flex w-full items-center gap-3.5 rounded-[24px] border border-black/[0.06] bg-white/55 px-4 py-3.5 text-left shadow-card backdrop-blur-xl', pulse > 0 && 'animate-pop')}
    >
      <div className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] transition-all duration-500 ease-spring', done ? 'bg-gold text-white' : 'bg-washi text-sumi/70')}>
        <Icon name={habit.icon} size={19} strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[14.5px] font-medium text-sumi">{habit.title}</p>
          {habit.isNew && <span className="rounded-full bg-sage/20 px-1.5 py-[1px] text-[9.5px] text-sage-deep">NEW</span>}
        </div>
        <div className="mt-1.5 flex items-center gap-[5px]">
          {last7.map((v, i) => (
            <span
              key={i}
              className={cx('h-[6px] w-[6px] rounded-full transition-all duration-500', v === null ? 'bg-sumi/[0.05]' : v ? 'bg-gold' : 'bg-sumi/10', i === 6 && 'ring-1 ring-gold/40 ring-offset-1 ring-offset-transparent')}
            />
          ))}
          <span className="ml-1.5 text-[10.5px] tabular text-sumi/40">{habit.time} · {streak}日連続</span>
        </div>
      </div>
      <div className={cx('flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-500 ease-spring', done ? 'scale-100 border-gold bg-gold' : 'scale-90 border-sumi/20')}>
        <svg width="16" height="16" viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={cx('check-draw', done && 'on')} />
        </svg>
      </div>
    </button>
  );
}

// ═════════════════════════════════════════════════════════════
//  Add Habit modal
// ═════════════════════════════════════════════════════════════
function AddHabitSheet({ onClose, onAdd }) {
  const [title, setTitle] = useState('');
  const [sub, setSub] = useState('');
  const [time, setTime] = useState('朝');
  const [icon, setIcon] = useState('Sprout');
  const [closing, setClosing] = useState(false);
  const inputRef = useRef();
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 450);
    return () => clearTimeout(t);
  }, []);

  const close = () => {
    setClosing(true);
    setTimeout(onClose, 320);
  };
  const submit = () => {
    if (!title.trim()) return;
    onAdd({ title: title.trim(), sub: sub.trim() || '小さく、丁寧に続ける', time, icon });
  };

  return (
    <div className="absolute inset-0 z-[60]">
      <div onClick={close} className={cx('absolute inset-0 bg-sumi/25 backdrop-blur-[3px] transition-opacity duration-300', closing ? 'opacity-0' : 'animate-fadeIn')} />
      <div className={cx('absolute inset-x-0 bottom-0 rounded-t-[36px] bg-washi px-6 pb-10 pt-3 shadow-float transition-transform duration-300 ease-silk', closing ? 'translate-y-full' : 'animate-modalUp')}>
        <div className="mx-auto h-[5px] w-10 rounded-full" style={{ background: 'rgba(28,28,30,0.12)' }} />
        <div className="mt-4 flex items-center justify-between">
          <div>
            <Eyebrow>New Ritual</Eyebrow>
            <h3 className="mt-1 font-serif text-[22px] text-sumi">新しい習慣を迎える</h3>
          </div>
          <button onClick={close} className="flex h-9 w-9 items-center justify-center rounded-full bg-sumi/[0.05] text-sumi/50 transition active:scale-90" aria-label="閉じる">
            <X size={17} strokeWidth={1.6} />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          <input
            ref={inputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="例：朝日を浴びる"
            maxLength={16}
            className="w-full rounded-[18px] border border-black/[0.06] bg-white/70 px-4 py-3.5 font-serif text-[16px] text-sumi outline-none placeholder:text-sumi/25 focus:border-gold/50"
          />
          <input
            value={sub}
            onChange={(e) => setSub(e.target.value)}
            placeholder="ひとことメモ（任意）"
            maxLength={24}
            className="w-full rounded-[18px] border border-black/[0.06] bg-white/70 px-4 py-3 text-[13px] text-sumi outline-none placeholder:text-sumi/25 focus:border-gold/50"
          />
        </div>

        <div className="no-scrollbar -mx-6 mt-3 flex gap-2 overflow-x-auto px-6">
          {HABIT_SUGGESTIONS.map((s) => (
            <button
              key={s.title}
              onClick={() => {
                setTitle(s.title);
                setSub(s.sub);
                setIcon(s.icon);
                setTime(s.time);
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-black/[0.06] bg-white/60 px-3 py-1.5 text-[11.5px] text-sumi/60 transition active:scale-95"
            >
              <Icon name={s.icon} size={12} strokeWidth={1.6} className="text-gold-deep" />
              {s.title}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <p className="text-[11px] tracking-[0.14em] text-sumi/40">時間帯</p>
          <div className="relative mt-2 grid grid-cols-3 rounded-full bg-sumi/[0.05] p-1">
            <span
              className="absolute inset-y-1 w-[calc((100%-8px)/3)] rounded-full bg-white shadow-sm transition-transform duration-500 ease-spring"
              style={{ transform: `translateX(${['朝', '昼', '夜'].indexOf(time) * 100}%)`, left: 4 }}
            />
            {[
              { t: '朝', I: Sun },
              { t: '昼', I: Leaf },
              { t: '夜', I: Moon },
            ].map(({ t, I }) => (
              <button key={t} onClick={() => setTime(t)} className={cx('relative flex items-center justify-center gap-1.5 py-2 text-[12.5px] transition-colors', time === t ? 'text-sumi' : 'text-sumi/40')}>
                <I size={13} strokeWidth={1.6} />
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <p className="text-[11px] tracking-[0.14em] text-sumi/40">しるし</p>
          <div className="mt-2 grid grid-cols-6 gap-2">
            {ICON_CHOICES.map((n) => (
              <button
                key={n}
                onClick={() => setIcon(n)}
                className={cx('flex aspect-square items-center justify-center rounded-[16px] border transition-all duration-300 ease-spring active:scale-90', icon === n ? 'border-gold bg-gold text-white scale-105' : 'border-black/[0.05] bg-white/60 text-sumi/55')}
                aria-label={n}
              >
                <Icon name={n} size={18} strokeWidth={1.5} />
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={submit}
          disabled={!title.trim()}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-sumi py-4 text-[14px] text-washi transition-all duration-300 ease-spring active:scale-[0.97] disabled:bg-sumi/15 disabled:text-sumi/35"
        >
          <Check size={16} strokeWidth={1.8} />
          この習慣を迎える
        </button>
      </div>
    </div>
  );
}
