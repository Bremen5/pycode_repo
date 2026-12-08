import { APPROACHES, REGIONS, TEXTURES, VITAL_PROFILES } from '../data/catalog'
import { careResponse } from '../logic/analytics'
import { PLATFORM_BASE_RECORDS, useStore } from '../state/store'

const LAYER_SHARE = [
  { label: '客観バイタル', share: 0.52, color: '#3A6FB5', desc: 'HRV・心拍・睡眠ステージ・歩行（ヘルスケア経由）' },
  { label: '主観の体性感覚', share: 0.27, color: '#256F6E', desc: '部位 × 質感 × 強度の10秒スキャン' },
  { label: '介入', share: 0.09, color: '#7E9B7C', desc: '実施したSomaticケアの種類・時間' },
  { label: '反応', share: 0.12, color: '#1A4D5A', desc: 'ケア前後の強度差と感覚の言語化' },
]

const REVENUE = [
  { who: '個人', model: 'プレミアム（長期レポート・PDF出力）', price: '月額 980円', role: '利用者獲得の入口' },
  { who: 'クリニック', model: '診察前サマリー受信・患者ダッシュボード', price: '1院 月額 29,800円', role: '主収益。整形外科・リハビリ科・心療内科' },
  { who: '企業（健康経営）', model: '従業員のセルフケアと産業医面談の事前共有', price: '1人 月額 400円', role: '一括導入でユーザー基盤を拡大' },
  { who: '研究・製薬', model: '同意取得済み・匿名加工データの共同研究', price: '案件単位', role: '同意と倫理審査を前提とした将来オプション' },
]

const CLINIC_PLAN = [
  { q: '27年 上期', v: 12 },
  { q: '27年 下期', v: 38 },
  { q: '28年 上期', v: 85 },
  { q: '28年 下期', v: 160 },
  { q: '29年 上期', v: 270 },
]

export default function Insights() {
  const { state, days } = useStore()
  const total = PLATFORM_BASE_RECORDS + state.addedRecords
  const lastSession = state.todaySessions[state.todaySessions.length - 1]
  const lastResult = lastSession?.results[0]
  const care = careResponse(days)
  const v = VITAL_PROFILES[state.mode].vitals
  const top = state.scan[0]

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm text-ink-3">投資家・提携医療機関向け</p>
        <h1 className="mt-1 text-[28px] lg:text-[34px] font-bold max-w-[22em] leading-snug">
          「どこが、どんなふうに」を、バイタルと同じ時間軸で残すデータ基盤
        </h1>
      </header>

      <section className="panel p-6 lg:p-8 grid lg:grid-cols-[1fr_1.2fr] gap-8 items-start">
        <div>
          <div className="text-sm text-ink-2">蓄積レコード数（全ユーザー、モック）</div>
          <div key={total} className="num count-tick mt-2 text-[48px] lg:text-[60px] font-light leading-none tracking-tight">{total.toLocaleString()}</div>
          <div className="mt-3 text-sm text-ink-2 num">
            このデモ操作で追加：<b className="text-teal font-medium">+{state.addedRecords.toLocaleString()}</b>
            <span className="text-ink-3">（スキャン・ケア完了・前後比較のたびに加算）</span>
          </div>
          <div className="mt-6 flex h-3 rounded-full overflow-hidden gap-[2px]" aria-hidden>
            {LAYER_SHARE.map((l) => <span key={l.label} style={{ width: `${l.share * 100}%`, background: l.color }} />)}
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
            {LAYER_SHARE.map((l) => (
              <li key={l.label} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} />
                {l.label}
                <span className="num text-ink-3 ml-auto">{Math.round(total * l.share).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="h-section">1件のレコードが持つ4つの層</h2>
          <p className="caption">いま操作しているデモのデータがそのまま入ります</p>
          <ol className="mt-4 relative space-y-2.5">
            {[
              { l: LAYER_SHARE[0], v: `HRV ${v.hrv}ms／深い睡眠 ${v.deepSleep}分／歩行差 ${v.asymmetry}%` },
              { l: LAYER_SHARE[1], v: top ? `${REGIONS[top.region].short}「${TEXTURES[top.texture].label}」強度 ${top.intensity}` : 'スキャン未記録' },
              { l: LAYER_SHARE[2], v: lastSession ? `${APPROACHES[lastSession.approach].label}（${lastSession.at}）` : 'ケア未実施：ケア画面で完了すると入ります' },
              { l: LAYER_SHARE[3], v: lastResult ? `${REGIONS[lastResult.region].short} ${lastResult.before} → ${lastResult.after}「${lastResult.feel}」` : '—' },
            ].map(({ l, v }, i) => (
              <li key={l.label} className="flex gap-4 items-stretch">
                <span className="num w-6 text-sm text-ink-3 pt-3 text-right">{i + 1}</span>
                <div className="flex-1 rounded-xl border border-line px-4 py-2.5" style={{ borderLeft: `4px solid ${l.color}` }}>
                  <div className="text-xs text-ink-3">{l.label}　{l.desc}</div>
                  <div className="mt-0.5 font-medium num">{v}</div>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-ink-2 leading-relaxed">
            ウェアラブルは「何が起きたか」を、問診票は「どこがつらいか」を別々に残します。SOMA-LINKは両者と、ケアへの反応までを同じ日付で結びます。この組み合わせが使うほど個人ごとに精度の上がる提案と、他社が後から揃えにくいデータ資産になります。
          </p>
        </div>
      </section>

      <section aria-labelledby="rev-h">
        <h2 id="rev-h" className="h-section">収益モデル</h2>
        <div className="mt-3 panel overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left text-ink-3 text-xs border-b border-line">
                <th className="font-normal p-4">支払う人</th>
                <th className="font-normal p-4">提供するもの</th>
                <th className="font-normal p-4">価格（仮）</th>
                <th className="font-normal p-4">位置づけ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {REVENUE.map((r) => (
                <tr key={r.who}>
                  <td className="p-4 font-medium whitespace-nowrap">{r.who}</td>
                  <td className="p-4">{r.model}</td>
                  <td className="p-4 num whitespace-nowrap">{r.price}</td>
                  <td className="p-4 text-ink-2">{r.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="panel p-6" aria-labelledby="clinic-h">
          <h2 id="clinic-h" className="h-section">提携クリニック数の計画</h2>
          <p className="caption">仮定値。整形外科・リハビリ科からの段階導入を想定</p>
          <div className="mt-5 flex items-end gap-4 h-44" role="img" aria-label="提携クリニック数の計画：12、38、85、160、270院">
            {CLINIC_PLAN.map((c) => (
              <div key={c.q} className="flex-1 flex flex-col items-center justify-end h-full">
                <span className="num text-sm mb-1">{c.v}</span>
                <span className="w-full max-w-[44px] rounded-t-[4px] bg-ink" style={{ height: `${(c.v / 270) * 100}%` }} />
                <span className="mt-2 text-[11px] text-ink-3 whitespace-nowrap">{c.q}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel p-6" aria-labelledby="val-h">
          <h2 id="val-h" className="h-section">提携医療機関にとっての価値</h2>
          <dl className="mt-4 space-y-4">
            <div className="grid grid-cols-[96px_1fr] gap-4">
              <dt className="num text-[28px] font-light leading-none">10秒</dt>
              <dd className="text-sm text-ink-2">患者がスキャンに使う時間。待合室で事前共有でき、問診票より部位と質感の情報量が多い</dd>
            </div>
            <div className="grid grid-cols-[96px_1fr] gap-4">
              <dt className="num text-[28px] font-light leading-none">{Math.round(care.adherence * 100)}%</dt>
              <dd className="text-sm text-ink-2">このデモ利用者の自宅ケア実施率。診察と診察のあいだの経過が記録として残る</dd>
            </div>
            <div className="grid grid-cols-[96px_1fr] gap-4">
              <dt className="num text-[28px] font-light leading-none">30日</dt>
              <dd className="text-sm text-ink-2">1枚のサマリーで振り返れる期間。HRVや歩行との重なりを医師が確認できる</dd>
            </div>
          </dl>
          <p className="caption mt-4">問診時間短縮などの効果は今後の実証で検証する仮説です。</p>
        </section>
      </div>

      <section className="panel p-6" aria-labelledby="guard-h">
        <h2 id="guard-h" className="h-section">設計上のガードレール</h2>
        <ul className="mt-3 grid md:grid-cols-2 gap-x-8 gap-y-3 text-sm leading-relaxed">
          <li><b className="font-medium">診断・治療をうたわない。</b>表示は「本人の記録」「指標との重なり」に限定し、病名や効果の断定をしない</li>
          <li><b className="font-medium">医療機器プログラム該当性の確認。</b>提案ロジックや表示の変更時は、該当性の判断を専門家と確認する</li>
          <li><b className="font-medium">要配慮個人情報の取り扱い。</b>共有は本人の明示的な操作のみ。期限付きで、閲覧履歴を本人に開示する</li>
          <li><b className="font-medium">二次利用は同意ベース。</b>研究利用は個別同意と匿名加工、倫理審査を前提とする</li>
        </ul>
      </section>
    </div>
  )
}
