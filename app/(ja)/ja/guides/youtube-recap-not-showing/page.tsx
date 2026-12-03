import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileDown,
  FolderArchive,
  History,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  UserCheck,
} from "lucide-react"

import JsonLd, { buildGuideStructuredData } from "@/components/json-ld"
import PlaybackFooter from "@/components/playback-footer"
import PlaybackHeader from "@/components/playback-header"
import { Button } from "@/components/ui/button"

const canonicalUrl = "https://playbackstats.com/ja/guides/youtube-recap-not-showing"
const enGuideUrl = "https://playbackstats.com/guides/youtube-recap-not-showing"

export const metadata: Metadata = {
  title: "YouTube ハイライトが見れない・出ない対処法（2026） | Playback Stats",
  description:
    "2026年の YouTube ハイライト（Recap）が見れない・表示されない原因と対処法を解説。段階的な配信やアプリ更新の確認に加え、Google Takeout でよく見るチャンネルや一番見た動画をブラウザ内だけで今すぐ確認する手順も紹介します。",
  alternates: {
    canonical: canonicalUrl,
    languages: {
      en: enGuideUrl,
      ja: canonicalUrl,
      "x-default": enGuideUrl,
    },
  },
  openGraph: {
    type: "article",
    url: canonicalUrl,
    siteName: "Playback Stats",
    locale: "ja_JP",
    alternateLocale: ["en_US"],
    title: "YouTube ハイライトが見れない・出ない対処法（2026） | Playback Stats",
    description:
      "YouTube ハイライト（Recap）が表示されない4つの原因と確認手順。Google Takeout を使えば、よく見るチャンネルや視聴ランキングをブラウザ内だけで今すぐ確認できます。",
    images: [{ url: "/og-youtube.jpg", width: 1200, height: 630, alt: "YouTube ハイライト対処法ガイド" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "YouTube ハイライトが見れない・出ない対処法（2026） | Playback Stats",
    description:
      "2026年 YouTube ハイライトが見れない時のチェックリストと、ログイン不要で視聴ランキングを確認できるローカル分析手順。",
    images: ["/og-youtube.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const checks = [
  {
    icon: CalendarClock,
    title: "段階的な順次配信（タイムラグ）",
    description:
      "YouTube の年間ハイライトは全アカウントへ一斉に届くのではなく、数日かけて段階的に配信されます。バナーが出ていない場合でも、ブラウザやアプリから youtube.com/recap を直接開いて反映済みか確認してみてください。",
  },
  {
    icon: Smartphone,
    title: "YouTube アプリのバージョンが古い",
    description:
      "古いバージョンのモバイルアプリではハイライトのカードが表示されないことがあります。App Store または Google Play で YouTube を最新化し、アプリを再起動して右下の「マイページ」タブを確認します。",
  },
  {
    icon: History,
    title: "再生履歴の一時停止・自動削除設定",
    description:
      "対象期間（おおむね1月〜11月）に YouTube の再生履歴を一時停止していたり、「3か月で自動削除」に設定していたりすると、公式ハイライトを生成するのに十分な視聴データが不足して表示されないことがあります。",
  },
  {
    icon: UserCheck,
    title: "アカウント種別や利用条件の制限",
    description:
      "保護者による管理対象アカウント、13歳未満のアカウント、シークレットモードでの視聴、一部のブランドアカウントや組織管理の Google アカウントは年間ハイライトの対象外になる場合があります。",
  },
]

const comparisonRows = [
  {
    dimension: "利用できる時期",
    recap: "主に12月ごろから順次公開され、閲覧期間も限定的",
    playback: "Google Takeout を出力すれば一年中いつでも確認可能",
  },
  {
    dimension: "対象期間",
    recap: "主に当年の1月〜11月（および一部のハイライトカード）",
    playback: "全期間の履歴に加え、2026年・直近12か月・各年別の切り替えに対応",
  },
  {
    dimension: "よく見るチャンネル・動画",
    recap: "公式のストーリー形式で上位クリエイターや傾向を要約表示",
    playback: "再生回数ベースのチャンネルランキング、繰り返し見た動画、ピーク時間帯・連続視聴日数を集計",
  },
  {
    dimension: "ログイン・プライバシー",
    recap: "ログイン中の Google / YouTube アカウント内で自動生成",
    playback: "ログイン・API キー・サーバー送信すべて不要。お使いのブラウザ内だけで処理完結",
  },
]

const steps = [
  {
    icon: FileDown,
    title: "Google Takeout で履歴を出力",
    description:
      "Google データ エクスポートを開き、「選択をすべて解除」→「YouTube と YouTube Music」を選択。「履歴」だけを残して作成します。初期設定の HTML のままでもそのまま分析でき、「複数の形式」で JSON に切り替えるとより高速・正確なタイムゾーンで処理できます。",
  },
  {
    icon: FolderArchive,
    title: "届いた ZIP ファイルを保存",
    description:
      "エクスポート完了メールから ZIP ファイルを端末に保存します。ZIP のまま読み込めるほか、解凍して履歴フォルダ内の watch-history.json や再生履歴.html を使っても構いません。",
  },
  {
    icon: History,
    title: "Playback Stats でそのまま集計",
    description:
      "Playback Stats に Takeout の ZIP、JSON、または HTML を読み込むと、ブラウザ内で即座に解析され、2026年のよく見るチャンネルや一番見た動画のダッシュボードが開きます。",
  },
]

const faqs = [
  {
    question: "youtube.com/recap を開いてもハイライトが表示されない理由は？",
    answer:
      "最も多い原因は、アカウントへの段階的配信がまだ届いていないケースです。そのほか、YouTube アプリが未更新、再生履歴の一時停止や3か月自動削除設定、ブランドアカウントや管理対象アカウントの利用などが該当します。",
  },
  {
    question: "ハイライトを待たずに 2026 年のよく見るチャンネルを確認できますか？",
    answer:
      "はい。Google Takeout（Google データ エクスポート）から YouTube の再生履歴を JSON 形式で出力し、Playback Stats に読み込めば、公式ハイライトを待たずに 2026 年や全期間のチャンネルランキング・一番見た動画を確認できます。",
  },
  {
    question: "再生履歴を一時停止・自動削除していた期間は復元できますか？",
    answer:
      "いいえ。Google に保存されなかった期間や自動削除済みの履歴は、公式ハイライトでも Google Takeout でも復元できません。Playback Stats はエクスポート内に残っている有効な視聴記録をすべて正確に集計します。",
  },
  {
    question: "iPhone や Android のスマホだけでも使えますか？",
    answer:
      "はい。スマホのブラウザから Google Takeout を作成し、ダウンロードした .zip または watch-history.json をそのまま Playback Stats で選択できます。ただし数年分の大容量データの場合は PC ブラウザの方が高速に処理できます。",
  },
  {
    question: "YouTube Music の再生履歴も一緒に集計されますか？",
    answer:
      "Google Takeout では YouTube と YouTube Music の履歴が同じ製品項目として出力されます。ダッシュボード上部には「YouTube Music を除外」トグルがあるため、通常の動画視聴だけを切り分けて見ることも可能です。",
  },
  {
    question: "視聴履歴ファイルはサーバーに送信されますか？",
    answer:
      "一切送信されません。ZIP の検証・解凍からグラフ生成まですべてお使いのブラウザタブ内でローカル実行され、Google ログインや API キーも不要です。",
  },
]

export default function JapaneseYouTubeRecapNotShowingGuide() {
  const structuredData = buildGuideStructuredData({
    url: canonicalUrl,
    headline: "YouTube ハイライトが見れない・出ない対処法（2026）",
    description:
      "2026年の YouTube ハイライトが見れない原因と対処法、Google Takeout を使ったローカル分析手順を解説。",
    inLanguage: "ja",
    breadcrumbs: [
      { name: "Playback Stats（日本語）", url: "https://playbackstats.com/ja" },
      { name: "YouTube ハイライト対処法", url: canonicalUrl },
    ],
    faqs,
  })

  return (
    <div className="dark flex min-h-screen flex-col bg-zinc-950 text-white">
      <JsonLd data={structuredData} />
      <PlaybackHeader activePlatform="youtube" guideHref="/ja#how-to-export" locale="ja" />

      <main id="main-content" className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[-14rem] top-[-16rem] h-[34rem] w-[34rem] rounded-full bg-red-500/10 blur-[110px]" />
            <div className="absolute right-[-12rem] top-[4rem] h-[28rem] w-[28rem] rounded-full bg-amber-400/[0.07] blur-[110px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="relative mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <nav aria-label="パンくずリスト" className="flex items-center justify-between gap-4">
              <Link
                href="/ja"
                className="inline-flex items-center gap-2 text-sm text-zinc-500 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Playback Stats（日本語）
              </Link>
              <Link
                href="/guides/youtube-recap-not-showing"
                hrefLang="en"
                lang="en"
                className="text-xs font-medium text-zinc-500 transition-colors hover:text-white"
              >
                English guide
              </Link>
            </nav>

            <div className="mt-12 max-w-4xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                YouTube ハイライト 2026 トラブル対処法
              </div>
              <h1 className="mt-7 text-balance text-3xl font-bold leading-[1.24] tracking-[-0.02em] text-white sm:text-5xl sm:leading-[1.2] lg:text-[3.25rem]">
                YouTube ハイライトが<span className="text-red-300">見れない・出ない</span>時の対処法と視聴ランキング確認
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-zinc-400 sm:text-lg">
                2026年の YouTube ハイライト（YouTube Recap / リキャップ）が表示されない場合は、まず下の4つの公式チェック項目を確認してください。配信を待たずに今すぐ振り返りたい場合や、全期間のよく見るチャンネル・一番見た動画を詳しく知りたい場合は、Google Takeout の履歴をブラウザ内だけで安全に集計できます。
              </p>
            </div>

            <div className="mt-10 rounded-3xl border border-red-500/20 bg-red-500/[0.07] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-200">最短の確認手順</p>
              <p className="mt-4 max-w-4xl text-base leading-8 text-zinc-200 sm:text-lg">
                公式ハイライトが表示されない場合や、2026年・全期間の正確なチャンネル回数や繰り返し再生した動画を今すぐ確認したい場合は、Google Takeout の再生履歴を Playback Stats に読み込むとすぐに確認できます。公式ハイライト自体は YouTube アプリを最新版へ更新したうえ、マイページや{" "}
                <code className="font-mono text-red-200">youtube.com/recap</code> から順次反映されます。
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-11 bg-red-500 font-semibold text-white hover:bg-red-400">
                  <Link href="/ja?period=2026#upload">
                    2026年の視聴履歴を分析する
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 border-white/15 bg-white/[0.05] text-white hover:bg-white/[0.1] hover:text-white"
                >
                  <Link href="https://takeout.google.com/" target="_blank" rel="noopener noreferrer">
                    Google Takeout を開く
                    <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <article className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <section aria-labelledby="causes-title">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">表示されない原因</p>
              <h2 id="causes-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                2026年 YouTube ハイライトが見れない 4 つの主な理由
              </h2>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {checks.map((item) => {
                const Icon = item.icon
                return (
                  <section key={item.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-7">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/[0.12] text-red-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-semibold text-white">{item.title}</h3>
                    <p className="mt-2.5 text-sm leading-7 text-zinc-400">{item.description}</p>
                  </section>
                )
              })}
            </div>
          </section>

          <section aria-labelledby="compare-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">違いを比較</p>
              <h2 id="compare-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                YouTube ハイライト 2026 と Playback Stats の比較
              </h2>
              <p className="mt-4 text-base leading-7 text-zinc-400">
                どちらも視聴履歴の振り返りに役立ちますが、データの扱い方が異なります。公式のまとめカードを楽しみたい場合は YouTube ハイライト、年間や全期間のよく見るチャンネル数・時間帯リズムを自分のタイミングで詳しく調べたい場合は Playback Stats が適しています。
              </p>
            </div>

            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10">
              <div
                role="region"
                aria-label="YouTube ハイライト 2026 と Playback Stats の比較表"
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead className="bg-white/[0.05] text-xs uppercase tracking-[0.12em] text-zinc-500">
                    <tr>
                      <th scope="col" className="px-5 py-4 font-semibold">項目</th>
                      <th scope="col" className="px-5 py-4 font-semibold">YouTube ハイライト 2026</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Playback Stats（Takeout）</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] bg-white/[0.02]">
                    {comparisonRows.map((row) => (
                      <tr key={row.dimension} className="align-top">
                        <th scope="row" className="px-5 py-5 font-semibold text-white">{row.dimension}</th>
                        <td className="px-5 py-5 leading-6 text-zinc-400">{row.recap}</td>
                        <td className="px-5 py-5 leading-6 text-zinc-200">{row.playback}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section aria-labelledby="steps-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">自分で振り返る手順</p>
              <h2 id="steps-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                よく見るチャンネル・視聴ランキングを確認する 3 ステップ
              </h2>
            </div>

            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => {
                const Icon = step.icon
                return (
                  <li key={step.title} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/[0.12] text-red-300">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-zinc-600">0{index + 1}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-white">{step.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-zinc-400">{step.description}</p>
                  </li>
                )
              })}
            </ol>
          </section>

          <section aria-labelledby="limits-title" className="mt-20 overflow-hidden rounded-3xl border border-amber-300/15 bg-amber-300/[0.05] sm:mt-24">
            <div className="grid gap-px bg-amber-200/10 lg:grid-cols-[0.82fr_1.18fr]">
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <TriangleAlert className="h-6 w-6 text-amber-200" aria-hidden="true" />
                <h2 id="limits-title" className="mt-5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Google Takeout データでわかること・わからないこと
                </h2>
                <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
                  Playback Stats はエクスポート内の再生記録のみを正確に集計します。データに含まれない総視聴時間を推測して水増ししたり、削除済みの履歴を補完したりすることはありません。
                </p>
              </div>
              <div className="bg-zinc-950/90 p-7 sm:p-9">
                <ul className="space-y-3 text-sm leading-6 text-zinc-400">
                  {[
                    "Google Takeout には再生日時・動画タイトル・URL・チャンネル名が記録されますが、各動画の正確な視聴分数（総視聴時間）は含まれません。",
                    "削除済み項目、シークレットモードでの再生、再生履歴を一時停止していた期間の記録はエクスポートに含まれません。",
                    "読み込み・広告除外・グラフ作成はすべてブラウザタブ内で完結し、Google ログインや外部サーバー保存は一切ありません。",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section aria-labelledby="faq-title" className="mt-20 sm:mt-24">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">よくある質問</p>
              <h2 id="faq-title" className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                YouTube ハイライト 2026 FAQ
              </h2>
            </div>
            <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
              {faqs.map((faq) => (
                <section key={faq.question} className="border-t border-white/10 pt-5">
                  <h3 className="font-semibold text-white">{faq.question}</h3>
                  <p className="mt-2 text-sm leading-7 text-zinc-400">{faq.answer}</p>
                </section>
              ))}
            </div>
          </section>

          <section aria-labelledby="related-title" className="mt-20 sm:mt-24">
            <div className="rounded-3xl border border-emerald-400/15 bg-gradient-to-br from-red-500/[0.12] via-white/[0.025] to-emerald-400/[0.05] p-7 sm:p-10">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                100% ブラウザ内ローカル分析
              </div>
              <h2 id="related-title" className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                今すぐ自分のよく見るチャンネル・一番見た動画を確認する
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                Google Takeout の ZIP または watch-history.json をお持ちなら、そのまま読み込むだけで 2026 年の視聴ダッシュボードとシェア用カードをローカル生成できます。
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="h-11 bg-red-500 font-semibold text-white hover:bg-red-400">
                  <Link href="/ja?period=2026#upload">
                    2026年の視聴履歴を分析する
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/ja">日本語トップページへ戻る</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/spotify">Spotify 再生履歴を分析</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.08] hover:text-white">
                  <Link href="/guides/how-to-see-most-watched-youtube-channels">Top Channels Guide (EN)</Link>
                </Button>
              </div>
            </div>
          </section>
        </article>
      </main>

      <PlaybackFooter locale="ja" />
    </div>
  )
}
