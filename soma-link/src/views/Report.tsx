import { useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import BodyMap, { HEAT_RAMP } from '../components/BodyMap'
import Timeline from '../components/Timeline'
import { APPROACHES, REGIONS, TEXTURES, TEXTURE_ORDER } from '../data/catalog'
import type { DayRecord, RegionId } from '../data/types'
import { HRV_LOW, LOWER, TRUNK, careResponse, dayFlags, fmtDate, maxIntensity, pearson, regionLoad, WEEKDAY } from '../logic/analytics'
import { useStore } from '../state/store'

const PATIENT = { id: 'SL-2048', profile: '40代・女性', note: 'デスクワーク中心、週2回の長距離歩行あり' }

export default function Report() {
  const { days: allDays, state } = useStore()
  const [period, setPeriod] = useState<14 | 30>(30)
  const [modal, setModal] = useState<'qr' | 'summary' | null>(null)
  const days = allDays.slice(-period)
  const r = useReport(days)

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-ink-3 num">利用者 {PATIENT.id}　{PATIENT.profile}</p>
          <h1 className="mt-1 text-[28px] lg:text-[34px] font-bold">診察室共有レポート</h1>
          <p className="caption mt-1 num">
            {fmtDate(days[0].date)}〜{fmtDate(days[days.length - 1].date)}（{period}日間）の本人記録とヘルスケアデータ
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="seg" role="group" aria-label="期間">
            <button aria-pressed={period === 14} onClick={() => setPeriod(14)}>14日</button>
            <button aria-pressed={period === 30} onClick={() => setPeriod(30)}>30日</button>
          </div>
          <button className="btn-ghost" onClick={() => setModal('qr')}>診察用QRを表示</button>
          <button className="btn-primary" onClick={() => setModal('summary')}>医師向けサマリーを出力</button>
        </div>
      </header>

      {/* Observations — written as records, not conclusions */}
      <section className="panel p-5 lg:p-6" aria-labelledby="obs-h">
        <h2 id="obs-h" className="h-section">この期間の記録から見えること</h2>
        <ul className="mt-3 grid md:grid-cols-3 gap-4">
          {r.observations.map((o) => (
            <li key={o.title} className="border-l-2 pl-4" style={{ borderColor: o.tone }}>
              <div className="font-medium leading-snug">{o.title}</div>
              <p className="mt-1 text-sm text-ink-2 leading-relaxed">{o.body}</p>
            </li>
          ))}
        </ul>
        <p className="caption mt-4">観察的な記録の集計です。診断や因果関係を示すものではありません。</p>
      </section>

      <div className="grid xl:grid-cols-[390px_1fr] gap-6 items-start">
        <section className="panel p-5 lg:p-6" aria-labelledby="heat-h">
          <h2 id="heat-h" className="h-section">違和感の部位ヒートマップ</h2>
          <p className="caption">記録日数 × 強度の合計（{period}日間）</p>
          <div className="mt-4 flex justify-center gap-2">
            <figure className="text-center">
              <BodyMap side="front" heat={r.heat} className="h-64 w-auto" />
              <figcaption className="text-xs text-ink-3">前面</figcaption>
            </figure>
            <figure className="text-center">
              <BodyMap side="back" heat={r.heat} className="h-64 w-auto" />
              <figcaption className="text-xs text-ink-3">背面</figcaption>
            </figure>
          </div>
          <div className="mt-3 flex items-center justify-center gap-1 text-[11px] text-ink-3" aria-hidden>
            少ない
            {HEAT_RAMP.map((c) => <span key={c} className="h-2.5 w-6 rounded-sm" style={{ background: c }} />)}
            多い
          </div>
          <table className="mt-5 w-full text-sm">
            <thead>
              <tr className="text-left text-ink-3 text-xs">
                <th className="font-normal pb-2">部位</th>
                <th className="font-normal pb-2 text-right">記録日</th>
                <th className="font-normal pb-2 text-right">平均強度</th>
                <th className="font-normal pb-2 pl-3">最多の質感</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line border-t border-line">
              {r.regions.slice(0, 6).map((x) => (
                <tr key={x.region}>
                  <td className="py-2 font-medium whitespace-nowrap">{REGIONS[x.region].short}</td>
                  <td className="py-2 text-right num">{x.days}</td>
                  <td className="py-2 text-right num">{x.mean.toFixed(1)}</td>
                  <td className="py-2 pl-3 text-ink-2">{TEXTURES[x.topTexture].label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel p-5 lg:p-6 min-w-0" aria-labelledby="tl-h">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 id="tl-h" className="h-section">客観バイタル × 主観の違和感</h2>
              <p className="caption">同じ日付で縦にそろえています。カーソルを合わせると日ごとの値を表示します。</p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-signal-soft border border-[#E6CFAE]" />HRV低下 × 体幹の違和感（{r.autonomicDays}日）</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border border-[#B9CCE6]" style={{ background: 'repeating-linear-gradient(45deg,#E3ECF6 0 2px,#B9CCE6 2px 3px)' }} />歩行差 × 下肢の違和感（{r.loadDays}日）</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sage" />自宅ケア</span>
            </div>
          </div>
          <div className="mt-4">
            <Timeline days={days} />
          </div>
        </section>
      </div>

      <div className="grid xl:grid-cols-[1fr_1fr] gap-6 items-start">
        <section className="panel p-5 lg:p-6 min-w-0" aria-labelledby="mx-h">
          <h2 id="mx-h" className="h-section">質感の推移</h2>
          <p className="caption">部位ごとの日別記録。色は強度、文字は質感の頭文字です。</p>
          <TextureMatrix days={days} regions={r.regions.slice(0, 6).map((x) => x.region)} />
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
            {TEXTURE_ORDER.map((t) => (
              <span key={t}><b className="font-medium">{TEXTURES[t].label[0]}</b> {TEXTURES[t].label}</span>
            ))}
          </div>
        </section>

        <section className="panel p-5 lg:p-6" aria-labelledby="care-h">
          <h2 id="care-h" className="h-section">自宅ケアと、その後の反応</h2>
          <div className="mt-4 flex items-end gap-6">
            <div>
              <div className="num text-[44px] font-light leading-none">{Math.round(r.care.adherence * 100)}<span className="text-xl">%</span></div>
              <div className="text-sm text-ink-2 mt-1 num">ケア実施率（違和感のあった{r.care.scanDays}日中 {r.care.sessionDays}日）</div>
            </div>
          </div>
          <h3 className="mt-6 text-sm text-ink-2">アプローチ別：ケア直後の強度の変化（平均）</h3>
          <ul className="mt-3 space-y-3">
            {r.care.approaches.map((a) => (
              <li key={a.approach} className="grid grid-cols-[minmax(0,1fr)_88px] sm:grid-cols-[176px_1fr_92px] items-center gap-3 text-sm">
                <span className="truncate">{APPROACHES[a.approach].label}</span>
                <span className="hidden sm:block h-3 rounded-full bg-paper overflow-hidden">
                  <span className="block h-full rounded-full bg-teal" style={{ width: `${(a.meanDrop / 3) * 100}%` }} />
                </span>
                <span className="num text-right">−{a.meanDrop.toFixed(1)} <span className="text-ink-3">n={a.n}</span></span>
              </li>
            ))}
          </ul>
          {r.care.reliable && (
            <p className="mt-4 text-sm leading-relaxed text-ink-2">
              本人の記録では「{APPROACHES[r.care.reliable.approach].label}」の後に違和感の強度が下がりやすい傾向があります（{r.care.reliable.n}回、改善記録率 {Math.round(r.care.reliable.improvedRate * 100)}%）。実施3回未満のアプローチは傾向の判断から除いています。
            </p>
          )}
          {state.todaySessions.length > 0 && (
            <div className="mt-5 rounded-xl bg-teal-soft/60 p-4">
              <div className="text-sm font-medium">本日の記録</div>
              <ul className="mt-2 space-y-1 text-sm">
                {state.todaySessions.flatMap((s) =>
                  s.results.map((e) => (
                    <li key={s.id + e.region} className="num">
                      {s.at}　{APPROACHES[s.approach].label}　{REGIONS[e.region].short} {e.before}→{e.after}「{e.feel}」
                    </li>
                  )),
                )}
              </ul>
            </div>
          )}
        </section>
      </div>

      {modal === 'qr' && <QrModal onClose={() => setModal(null)} />}
      {modal === 'summary' && <SummaryModal days={days} period={period} onClose={() => setModal(null)} />}
    </div>
  )
}

function useReport(days: DayRecord[]) {
  return useMemo(() => {
    const regions = regionLoad(days)
    const maxLoad = regions[0]?.load ?? 1
    const heat: Partial<Record<RegionId, number>> = {}
    regions.forEach((x) => (heat[x.region] = Math.max(1, Math.ceil((x.load / maxLoad) * 5))))
    const flags = days.map(dayFlags)
    const autonomicDays = flags.filter((f) => f.includes('autonomic')).length
    const loadDays = flags.filter((f) => f.includes('load')).length
    const rHrv = pearson(days.map((d) => d.vitals.hrv), days.map((d) => maxIntensity(d, TRUNK)))
    const rGait = pearson(days.map((d) => d.vitals.asymmetry), days.map((d) => maxIntensity(d, LOWER)))
    const cr = careResponse(days)
    const care = { ...cr, reliable: cr.approaches.find((a) => a.n >= 3) }
    const top = regions[0]

    const observations = [
      {
        title: top ? `${REGIONS[top.region].name}の「${TEXTURES[top.topTexture].label}」が最も多い記録` : '違和感の記録はありません',
        body: top ? `${days.length}日中${top.days}日、平均強度${top.mean.toFixed(1)}。最大${top.peak}。` : '',
        tone: '#256F6E',
      },
      {
        title: `HRVが${HRV_LOW}ms未満の日に、体幹の違和感が重なる`,
        body: `該当${autonomicDays}日。HRVと体幹の違和感強度の相関係数 r = ${rHrv.toFixed(2)}（n=${days.length}）。`,
        tone: '#C9822E',
      },
      {
        title: '歩行の左右差が広がる日に、下肢の違和感が重なる',
        body: `該当${loadDays}日。歩行非対称性と下肢の違和感強度の相関係数 r = ${rGait.toFixed(2)}（n=${days.length}）。`,
        tone: '#3A6FB5',
      },
    ]
    return { regions, heat, autonomicDays, loadDays, rHrv, rGait, care, observations }
  }, [days])
}

function TextureMatrix({ days, regions }: { days: DayRecord[]; regions: RegionId[] }) {
  const [tip, setTip] = useState<string | null>(null)
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="border-separate border-spacing-[2px]">
        <tbody>
          {regions.map((rg) => (
            <tr key={rg}>
              <th className="pr-2 text-left text-[13px] font-medium whitespace-nowrap">{REGIONS[rg].short}</th>
              {days.map((d, i) => {
                const s = d.scans.find((x) => x.region === rg)
                const label = `${fmtDate(d.date)}（${WEEKDAY[d.date.getDay()]}）${REGIONS[rg].short}：${s ? `${TEXTURES[s.texture].label} 強度${s.intensity}` : '記録なし'}`
                return (
                  <td
                    key={i}
                    title={label}
                    onMouseEnter={() => setTip(label)}
                    onMouseLeave={() => setTip(null)}
                    className="h-6 w-[14px] min-w-[14px] rounded-[3px] text-center text-[9px] leading-6 text-white"
                    style={{ background: s ? HEAT_RAMP[s.intensity - 1] : '#EEF2F1' }}
                  >
                    {s && s.intensity >= 3 ? TEXTURES[s.texture].label[0] : ''}
                  </td>
                )
              })}
            </tr>
          ))}
          <tr>
            <td />
            {days.map((d, i) => (
              <td key={i} className="text-[9px] text-ink-3 text-center num">{i % 7 === 0 ? fmtDate(d.date) : i === days.length - 1 ? '今日' : ''}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <div className="h-5 mt-1 text-xs text-ink-2 num" aria-live="polite">{tip}</div>
    </div>
  )
}

/* ---------------- Modals ---------------- */

function Modal({ children, onClose, label, wide }: { children: React.ReactNode; onClose: () => void; label: string; wide?: boolean }) {
  return (
    <div className="fixed inset-0 !mt-0 z-50 flex items-start justify-center bg-ink/60 p-3 sm:p-8 overflow-y-auto" role="dialog" aria-modal aria-label={label} onClick={onClose}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className={`sheet-in relative w-full ${wide ? 'max-w-[860px]' : 'max-w-md'}`} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

function QrModal({ onClose }: { onClose: () => void }) {
  const token = 'K7Q2-X9F4'
  return (
    <Modal onClose={onClose} label="診察用QRコード">
      <div className="panel p-7 text-center">
        <h2 className="text-xl font-bold">受付または診察室で読み取ってもらう</h2>
        <p className="caption mt-1">医療機関側の画面に、過去30日のサマリーが表示されます</p>
        <div className="mt-6 inline-flex rounded-2xl border border-line p-4">
          <QRCodeSVG value={`https://soma-link.example/share/${token}?scope=summary30`} size={200} fgColor="#13294B" level="M" />
        </div>
        <div className="mt-3 num tracking-[0.2em] text-lg">{token}</div>
        <ul className="mt-5 text-left text-sm text-ink-2 space-y-1.5">
          <li>共有範囲：違和感の記録、ヘルスケア指標、ケア記録（30日分）</li>
          <li>有効期限：発行から24時間。閲覧履歴はアプリに残ります</li>
          <li>共有はいつでもアプリから停止できます</li>
        </ul>
        <button className="btn-primary mt-6 w-full" onClick={onClose} autoFocus>閉じる</button>
      </div>
    </Modal>
  )
}

function SummaryModal({ days, period, onClose }: { days: DayRecord[]; period: number; onClose: () => void }) {
  const r = useReport(days)
  const avg = (f: (d: DayRecord) => number) => days.reduce((s, d) => s + f(d), 0) / days.length
  const flagged = days.filter((d) => dayFlags(d).length)
  const issued = new Date()

  return (
    <Modal onClose={onClose} label="医師向けサマリーのプレビュー" wide>
      <div className="flex justify-between items-center mb-3 rounded-full bg-ink text-white pl-5 pr-2 py-2">
        <span className="text-sm">医師向けサマリーのプレビュー（A4縦）</span>
        <div className="flex gap-2">
          <button className="btn bg-white text-ink h-9" onClick={() => window.print()}>印刷・PDFで保存</button>
          <button className="btn border border-white/50 text-white h-9" onClick={onClose} autoFocus>閉じる</button>
        </div>
      </div>
      <article id="print-sheet" className="bg-white rounded-lg shadow-xl px-8 sm:px-12 py-10 text-[13px] leading-relaxed text-ink">
        <header className="flex justify-between items-start border-b-2 border-ink pb-3">
          <div>
            <div className="num text-xs tracking-[0.14em] text-ink-3">SOMA-LINK PHR SUMMARY</div>
            <h2 className="text-xl font-bold mt-1">体性感覚記録・バイタル連携サマリー</h2>
            <div className="mt-1 num">
              {PATIENT.id}　{PATIENT.profile}　対象期間 {fmtDate(days[0].date)}〜{fmtDate(days[days.length - 1].date)}（{period}日）
            </div>
          </div>
          <div className="text-right">
            <QRCodeSVG value="https://soma-link.example/share/K7Q2-X9F4?scope=summary30" size={64} fgColor="#13294B" />
            <div className="text-[10px] text-ink-3 mt-1 num">発行 {issued.getFullYear()}/{issued.getMonth() + 1}/{issued.getDate()}</div>
          </div>
        </header>

        <section className="mt-5">
          <h3 className="font-bold border-l-4 border-teal pl-2">本人が記録した違和感（主観）</h3>
          <table className="mt-2 w-full">
            <thead className="text-ink-3 text-[11px]">
              <tr><th className="text-left font-normal">部位</th><th className="text-left font-normal">主な質感（本人の表現）</th><th className="text-right font-normal">記録日</th><th className="text-right font-normal">平均／最大</th></tr>
            </thead>
            <tbody>
              {r.regions.slice(0, 5).map((x) => (
                <tr key={x.region} className="border-t border-line">
                  <td className="py-1 font-medium">{REGIONS[x.region].name}</td>
                  <td className="py-1">{[...x.textures.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => `${TEXTURES[t].label}(${n})`).join('、')}</td>
                  <td className="py-1 text-right num">{x.days}/{period}</td>
                  <td className="py-1 text-right num">{x.mean.toFixed(1)}／{x.peak}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-5 grid grid-cols-2 gap-6">
          <div>
            <h3 className="font-bold border-l-4 border-vital pl-2">ヘルスケア指標（期間平均）</h3>
            <dl className="mt-2 grid grid-cols-2 gap-y-1 num">
              <dt className="text-ink-2">HRV</dt><dd className="text-right">{avg((d) => d.vitals.hrv).toFixed(0)} ms</dd>
              <dt className="text-ink-2">安静時心拍数</dt><dd className="text-right">{avg((d) => d.vitals.rhr).toFixed(0)} bpm</dd>
              <dt className="text-ink-2">深い睡眠</dt><dd className="text-right">{avg((d) => d.vitals.deepSleep).toFixed(0)} 分</dd>
              <dt className="text-ink-2">歩数</dt><dd className="text-right">{Math.round(avg((d) => d.vitals.steps)).toLocaleString()} 歩</dd>
              <dt className="text-ink-2">歩行非対称性</dt><dd className="text-right">{avg((d) => d.vitals.asymmetry).toFixed(1)} %</dd>
            </dl>
          </div>
          <div>
            <h3 className="font-bold border-l-4 border-signal pl-2">同じ日に重なった記録</h3>
            <p className="mt-2">HRV {HRV_LOW}ms未満 × 体幹の違和感≧3：<b className="num">{r.autonomicDays}日</b>（r = {r.rHrv.toFixed(2)}）</p>
            <p>歩行非対称性 6%超 × 下肢の違和感≧3：<b className="num">{r.loadDays}日</b>（r = {r.rGait.toFixed(2)}）</p>
            <p className="mt-1 text-ink-2 num">該当日：{flagged.slice(-8).map((d) => fmtDate(d.date)).join('、')}</p>
          </div>
        </section>

        <section className="mt-5">
          <h3 className="font-bold border-l-4 border-sage pl-2">自宅でのSomaticケアと直後の反応</h3>
          <p className="mt-2">実施率 <b className="num">{Math.round(r.care.adherence * 100)}%</b>（違和感のあった{r.care.scanDays}日中 {r.care.sessionDays}日）</p>
          <p className="num">
            {r.care.approaches.map((a) => `${APPROACHES[a.approach].label}：平均 −${a.meanDrop.toFixed(1)}（n=${a.n}）`).join('　／　')}
          </p>
        </section>

        <section className="mt-5 rounded-md bg-paper p-3">
          <h3 className="font-bold">診察時に確認したい点（本人メモ）</h3>
          <ul className="mt-1 list-disc pl-5">
            <li>寝不足の週に、胸の奥が詰まって深く息が吸えない感じが続く</li>
            <li>長く歩いた翌日、左ふくらはぎが冷えて重い。左右差が気になる</li>
          </ul>
        </section>

        <footer className="mt-6 border-t border-line pt-3 text-[10.5px] text-ink-3 leading-relaxed">
          本サマリーは利用者本人の主観的な体感記録と、ウェアラブル端末から取得した指標を並べて集計したものです。医学的な診断・評価を示すものではありません。相関係数は観察データにもとづく参考値であり、因果関係を示しません。
        </footer>
      </article>
    </Modal>
  )
}
