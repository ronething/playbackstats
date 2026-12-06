import type { Metadata } from "next"

import { localeNames, type Locale } from "@/lib/i18n"

const baseUrl = "https://playbackstats.com"

export const localizedGuideLocales = ["de", "fr", "es", "ja"] as const
export type LocalizedGuideLocale = (typeof localizedGuideLocales)[number]

export type LocalizedGuideSlug =
  | "how-to-see-most-watched-youtube-channels"
  | "youtube-recap-not-showing"

const guideOgLocales: Record<Locale, string> = {
  en: "en_US",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  ja: "ja_JP",
}

export function isLocalizedGuideLocale(value: string | null | undefined): value is LocalizedGuideLocale {
  return Boolean(value && (localizedGuideLocales as readonly string[]).includes(value))
}

export function localizeGuidePath(locale: Locale, slug: LocalizedGuideSlug): string {
  return isLocalizedGuideLocale(locale) ? `/${locale}/guides/${slug}` : `/guides/${slug}`
}

export function getGuideLanguageAlternates(slug: LocalizedGuideSlug): Record<string, string> {
  const enUrl = `${baseUrl}/guides/${slug}`
  return {
    en: enUrl,
    ...Object.fromEntries(
      localizedGuideLocales.map((locale) => [locale, `${baseUrl}/${locale}/guides/${slug}`]),
    ),
    "x-default": enUrl,
  }
}

export function getGuideAlternateLinks(
  slug: LocalizedGuideSlug,
  currentLocale: Locale,
): Array<{ locale: Locale; href: string; label: string }> {
  const allLocales: Locale[] = ["en", ...localizedGuideLocales]
  return allLocales
    .filter((candidate) => candidate !== currentLocale)
    .map((candidate) => ({
      locale: candidate,
      href: localizeGuidePath(candidate, slug),
      label: localeNames[candidate],
    }))
}

export interface MostWatchedChannelsGuideContent {
  meta: {
    title: string
    description: string
    ogDescription: string
    ogImageAlt: string
    twitterDescription: string
  }
  structuredData: {
    headline: string
    description: string
    homeBreadcrumbName: string
    pageBreadcrumbName: string
  }
  breadcrumbAriaLabel: string
  homeLabel: string
  badge: string
  h1Prefix: string
  h1Highlight: string
  h1Suffix?: string
  intro: string
  quickAnswerLabel: string
  quickAnswerBeforeJson: string
  quickAnswerMiddle: string
  quickAnswerAfterHtml: string
  formatNoticeLabel: string
  formatNoticeBody: string
  openTakeoutLabel: string
  seeStepsLabel: string
  options: {
    eyebrow: string
    title: string
    description: string
    eventCard: {
      title: string
      description: string
      linkLabel: string
    }
    rankingCard: {
      title: string
      description: string
      linkLabel: string
    }
  }
  stepsSection: {
    eyebrow: string
    title: string
    description: string
    note: string
    items: Array<{ title: string; description: string }>
  }
  rankingSection: {
    eyebrow: string
    title: string
    description: string
    rules: Array<{ title: string; source: string; description: string }>
  }
  limitationsSection: {
    title: string
    description: string
    items: string[]
  }
  privacySection: {
    title: string
    description: string
  }
  faqSection: {
    eyebrow: string
    title: string
    items: Array<{ question: string; answer: string }>
  }
  nextSection: {
    title: string
    description: string
    primaryCta: string
    recapGuideCta: string
    homeCta: string
    spotifyCta: string
    jsonGuideCta: string
  }
}

export interface RecapNotShowingGuideContent {
  meta: {
    title: string
    description: string
    ogDescription: string
    ogImageAlt: string
    twitterDescription: string
  }
  structuredData: {
    headline: string
    description: string
    homeBreadcrumbName: string
    pageBreadcrumbName: string
  }
  breadcrumbAriaLabel: string
  homeLabel: string
  badge: string
  h1Prefix: string
  h1Highlight: string
  h1Suffix: string
  intro: string
  fastestFixLabel: string
  fastestFixBeforeCode: string
  fastestFixAfterCode: string
  primaryCta: string
  openTakeoutLabel: string
  causesSection: {
    eyebrow: string
    title: string
    checks: Array<{ title: string; description: string }>
  }
  compareSection: {
    eyebrow: string
    title: string
    description: string
    tableAriaLabel: string
    headers: {
      dimension: string
      recap: string
      playback: string
    }
    rows: Array<{ dimension: string; recap: string; playback: string }>
  }
  stepsSection: {
    eyebrow: string
    title: string
    items: Array<{ title: string; description: string }>
  }
  limitsSection: {
    title: string
    description: string
    items: string[]
  }
  faqSection: {
    eyebrow: string
    title: string
    items: Array<{ question: string; answer: string }>
  }
  relatedSection: {
    badge: string
    title: string
    description: string
    primaryCta: string
    channelsGuideCta: string
    homeCta: string
    spotifyCta: string
  }
}

export const mostWatchedChannelsGuides: Record<LocalizedGuideLocale, MostWatchedChannelsGuideContent> = {
  ja: {
    meta: {
      title: "YouTube でよく視聴したチャンネルを見る方法（2026・全期間） | Playback Stats",
      description:
        "2026年や全期間の YouTube でよく視聴したチャンネル・自分の視聴ランキングを確認する方法を解説。Google Takeout の履歴（ZIP / JSON / HTML）をブラウザ内だけで安全に集計できます。",
      ogDescription:
        "YouTube のよく見るチャンネル・一番見た動画を、2026年や全期間の再生履歴からブラウザ内だけで集計。Google ログイン不要。",
      ogImageAlt: "YouTube よく視聴したチャンネル確認ガイド",
      twitterDescription:
        "Google Takeout の再生履歴から、YouTube でよく視聴したチャンネルや自分の視聴ランキングをローカル集計する手順。",
    },
    structuredData: {
      headline: "YouTube でよく視聴したチャンネルを見る方法（2026・全期間）",
      description:
        "Google Takeout の YouTube 視聴履歴を使って、2026年や全期間のよく視聴したチャンネル・自分の視聴ランキングをブラウザ内だけで確認する手順。",
      homeBreadcrumbName: "Playback Stats（日本語）",
      pageBreadcrumbName: "よく視聴したチャンネルを見る方法",
    },
    breadcrumbAriaLabel: "パンくずリスト",
    homeLabel: "Playback Stats（日本語）",
    badge: "YouTube 視聴履歴ガイド",
    h1Prefix: "YouTube で",
    h1Highlight: "よく視聴したチャンネル",
    h1Suffix: "を見る方法",
    intro:
      "Google Takeout（Google データ エクスポート）の YouTube 履歴を読み込むだけで、どのチャンネルや動画を何回見たかをブラウザ内だけで集計できます。Google ログインやサーバー送信は不要です。",
    quickAnswerLabel: "最短で確認する方法",
    quickAnswerBeforeJson:
      "Google Takeout で「選択をすべて解除」→「YouTube と YouTube Music」→「履歴」だけを書き出し、届いた ZIP（解凍不要）、",
    quickAnswerMiddle: "、または ",
    quickAnswerAfterHtml:
      " をそのままアップロード枠（スマホは下・PCは右）で選ぶだけです。よく視聴したチャンネルは再生回数順に並び、繰り返し見た動画は URL ごとに集計されます（総視聴時間ではなく再生回数のランキングです）。",
    formatNoticeLabel: "HTML・JSON 両対応：",
    formatNoticeBody:
      "Google Takeout 初期設定の ZIP（再生履歴.html）をそのまま読み込めます。「複数の形式」で JSON に切り替えると、より高速かつ正確な UTC タイムスタンプで処理できます。",
    openTakeoutLabel: "Google Takeout を開く",
    seeStepsLabel: "4 ステップのエクスポート手順",
    options: {
      eyebrow: "目的に合う確認方法",
      title: "1本の動画を探すか、自分の視聴ランキングを作るか",
      description:
        "過去に見た特定の動画を探したいのか、1年分・全期間のよく見るチャンネルを一覧化したいのかで適した方法が異なります。",
      eventCard: {
        title: "特定の視聴履歴を日付で探す",
        description:
          "1本ずつの動画検索や削除には、YouTube 公式の履歴管理画面が便利です。公式の年間まとめ（YouTube ハイライト）が見れない場合は、専用トラブル対処法もあわせて確認してください。",
        linkLabel: "YouTube ハイライトが見れない時の対処法",
      },
      rankingCard: {
        title: "よく視聴したチャンネル・動画をランキング化",
        description:
          "全期間や 2026 年の視聴傾向をまとめて比較したい場合は Google Takeout を出力します。Playback Stats がチャンネル名と動画 URL をブラウザ内でローカル集計します。",
        linkLabel: "watch-history.json のデータ構造を見る（EN）",
      },
    },
    stepsSection: {
      eyebrow: "4 ステップ手順",
      title: "Google Takeout からよく見るチャンネルを集計する手順",
      description:
        "Google データ エクスポートでは対象サービスを絞り込めます。YouTube の「履歴」だけに絞っておくと、エクスポートが速くファイルサイズも小さく抑えられます。",
      note:
        "Google の仕様上、エクスポート作成をリクエストした直後の視聴分はアーカイブに含まれない場合があります。初期設定の HTML（再生履歴.html）でも JSON（watch-history.json / 再生履歴.json）でもそのまま読み込めます。",
      items: [
        {
          title: "Google Takeout で YouTube 履歴をリクエスト",
          description:
            "Google Takeout を開いて「選択をすべて解除」を押し、「YouTube と YouTube Music」にチェックを入れます。「YouTube のすべてのデータが含まれます」で「履歴」だけを残してください。初期設定の HTML のままでも使えますが、「複数の形式」で JSON にすると高速に処理できます。",
        },
        {
          title: "届いた Takeout の ZIP をダウンロード",
          description:
            "Google からエクスポート完了の通知が届いたら、ZIP ファイルを端末に保存します。Playback Stats は ZIP のまま直接読み込めるため解凍不要です。解凍済みの watch-history.json や再生履歴.html を選んでも構いません。",
        },
        {
          title: "ZIP・JSON・HTML ファイルをここで選択",
          description:
            "このページ上部（または日本語トップページ）で Takeout の ZIP、watch-history.json、または再生履歴.html を選択します。ファイルは現在のブラウザタブ内だけで処理され、サーバーには一切送信されません。",
        },
        {
          title: "2026年・全期間の視聴ランキングを確認",
          description:
            "よく視聴したチャンネルランキングや繰り返し見た動画、時間帯別の視聴リズム、連続視聴日数をすぐに確認できます。2026年だけ・直近12か月・全期間の切り替えや YouTube Music の除外にも対応しています。",
        },
      ],
    },
    rankingSection: {
      eyebrow: "集計ルール",
      title: "チャンネル・動画ランキングの計算方法",
      description:
        "Playback Stats はタイトルまたは動画 URL を持つ有効な視聴記録を 1 イベントとして数え、以下のフィールドからランキングを生成します。",
      rules: [
        {
          title: "チャンネル別ランキング",
          source: "subtitles[].name",
          description:
            "チャンネル名が含まれる有効な視聴記録ごとに 1 回として加算し、視聴回数の多い順に並べます。",
        },
        {
          title: "繰り返し見た動画ランキング",
          source: "titleUrl",
          description:
            "同じ動画 URL を持つ記録をまとめて集計します。URL を識別キーにすることで、タイトル表記ゆれの影響を抑えています。",
        },
        {
          title: "集計期間と視聴リズム",
          source: "time",
          description:
            "有効なタイムスタンプから対象年（2026年・全期間など）やピーク時間帯・連続視聴日数を算出します。",
        },
      ],
    },
    limitationsSection: {
      title: "記憶や公式表示と少し違うことがある理由",
      description:
        "ランキングはエクスポートファイル内に実在する記録だけをもとに算出しています。Google に保存されなかった履歴や削除済みの記録を推測で補うことはありません。",
      items: [
        "再生履歴を一時停止していた期間の視聴記録は Google Takeout に含まれません。",
        "手動削除または自動削除（3か月・18か月・36か月）で消えた履歴は復元できません。",
        "削除済み・非公開動画などでチャンネル名（subtitles[].name）が欠けている記録は、チャンネル別ランキングには加算されません。",
        "動画 URL（titleUrl）が欠けている記録は、同一動画の繰り返し再生としてまとめられません。",
        "YouTube のエクスポートには正確な視聴分数（総視聴時間）が含まれないため、総時間ではなく再生回数で順位付けしています。",
      ],
    },
    privacySection: {
      title: "視聴履歴はすべて端末内だけで処理",
      description:
        "Playback Stats は Takeout の ZIP・JSON・HTML をブラウザ内だけで解析し、現在のタブ内のみに軽量な集計結果を保持します。元ファイルのアップロード先はなく、Google ログインや API キーも不要です。",
    },
    faqSection: {
      eyebrow: "よくある質問",
      title: "よく視聴したチャンネル確認の FAQ",
      items: [
        {
          question: "YouTube ハイライト（Recap）2026 との違いは何ですか？",
          answer:
            "公式の YouTube ハイライトは 1月〜11月ごろを中心にアプリ内で段階的に配信され、閲覧期間も限られています。Playback Stats は自分の Google Takeout 履歴を使うため、ハイライトがまだ届いていなくても 2026 年や全期間のよく視聴したチャンネルをいつでも確認できます。",
        },
        {
          question: "「よく視聴したチャンネル」は視聴時間の合計順ですか？",
          answer:
            "いいえ、記録された再生回数の多い順です。Google Takeout の再生履歴には各動画の視聴分数（何分再生したか）が含まれないため、推測で総視聴時間を作らず正確な再生回数でランキングしています。",
        },
        {
          question: "見ているはずのチャンネルがランキングに出てこないのはなぜ？",
          answer:
            "履歴を一時停止していた・自動削除設定にしていた場合のほか、動画やチャンネルが削除・非公開になってチャンネル情報が欠落した記録はチャンネル別集計に含まれません。",
        },
        {
          question: "YouTube Music で聴いた曲もチャンネルランキングに混ざりますか？",
          answer:
            "Google Takeout では YouTube と YouTube Music の履歴が同じファイルに含まれます。集計後のダッシュボード上部で「YouTube Music を除外」をオンにすれば、通常の YouTube チャンネルだけで確認できます。",
        },
        {
          question: "視聴履歴ファイルはサーバーにアップロードされますか？",
          answer:
            "一切送信されません。解凍から集計までブラウザタブ内で完結しており、Google アカウント連携も不要です。",
        },
      ],
    },
    nextSection: {
      title: "今すぐ自分のよく視聴したチャンネルを確認する",
      description:
        "Google Takeout の ZIP・JSON・HTML を選ぶだけで、2026年や全期間の個人用ダッシュボードをローカル生成できます。サンプルデータではなく、あなた自身の履歴だけをもとに集計されます。",
      primaryCta: "視聴履歴を分析する",
      recapGuideCta: "YouTube ハイライトが見れない対処法",
      homeCta: "日本語トップページへ",
      spotifyCta: "Spotify 履歴を分析",
      jsonGuideCta: "watch-history.json 解説（EN）",
    },
  },

  es: {
    meta: {
      title: "Cómo ver tus canales más vistos en YouTube (2026) | Playback Stats",
      description:
        "Descubre tus canales principales de YouTube en 2026 y todo tu historial, aunque no salga Recap. Exporta Google Takeout y analízalo en tu navegador.",
      ogDescription:
        "Consulta tus canales más vistos y videos repetidos en YouTube durante 2026 o todo tu historial, sin iniciar sesión ni subir archivos.",
      ogImageAlt: "Guía para ver tus canales más vistos en YouTube",
      twitterDescription:
        "Forma privada y local en tu navegador para ver tu ranking de canales principales y videos más vistos en YouTube.",
    },
    structuredData: {
      headline: "Cómo ver tus canales más vistos en YouTube (2026)",
      description:
        "Consulta tus canales principales de YouTube en 2026 y en todo tu historial con Google Takeout de forma privada en tu navegador.",
      homeBreadcrumbName: "Playback Stats (Español)",
      pageBreadcrumbName: "Canales más vistos en YouTube",
    },
    breadcrumbAriaLabel: "Ruta de navegación",
    homeLabel: "Playback Stats (Español)",
    badge: "Guía del historial de YouTube",
    h1Prefix: "Cómo ver tus",
    h1Highlight: "canales más vistos en YouTube",
    intro:
      "Exporta tu historial de reproducciones de YouTube con Google Takeout para contar cuántas veces aparece cada canal y cada video. Playback Stats genera tu ranking de canales principales de forma local en tu navegador, sin conectar tu cuenta de Google ni subir el archivo.",
    quickAnswerLabel: "Respuesta rápida",
    quickAnswerBeforeJson:
      "Exporta tu historial de YouTube desde Google Takeout y arrastra aquí el archivo ZIP (HTML o JSON), ",
    quickAnswerMiddle: " o ",
    quickAnswerAfterHtml:
      ". Tus canales principales se ordenan por número de reproducciones registradas con nombre de canal, y los videos repetidos se agrupan por su URL de YouTube. Es un ranking de frecuencia real, no de minutos estimados.",
    formatNoticeLabel: "Compatible con HTML y JSON:",
    formatNoticeBody:
      "El ZIP por defecto de Google Takeout funciona directamente (incluido historial-de-reproducciones.html). Cambiar el historial a JSON en «Varios formatos» es opcional para un análisis más rápido y marcas de tiempo UTC exactas.",
    openTakeoutLabel: "Abrir Google Takeout",
    seeStepsLabel: "Ver guía en 4 pasos",
    options: {
      eyebrow: "Elige la vista adecuada",
      title: "Buscar un video concreto o crear tu ranking de canales",
      description:
        "El mejor método depende de si quieres encontrar una reproducción puntual o ver tu top de canales en 2026 y en todo tu historial.",
      eventCard: {
        title: "Encontrar una reproducción concreta",
        description:
          "Usa el historial nativo de YouTube para buscar o filtrar videos individuales por fecha. Si estabas buscando el resumen anual oficial y no te sale, revisa nuestra guía de soluciones para YouTube Recap.",
        linkLabel: "¿No te aparece YouTube Recap? Ver soluciones",
      },
      rankingCard: {
        title: "Ordenar tus canales principales y videos repetidos",
        description:
          "Usa una exportación de Google Takeout cuando quieras sumar miles de reproducciones. Playback Stats agrupa los canales y videos directamente en tu navegador sin enviar datos a ningún servidor.",
        linkLabel: "Entender los campos de watch-history.json (EN)",
      },
    },
    stepsSection: {
      eyebrow: "Paso a paso",
      title: "Convierte tu archivo de Takeout en tu top de canales",
      description:
        "Google te permite elegir exactamente qué productos incluir en la descarga. Selecciona solo el historial de YouTube para que el archivo sea ligero y rápido de analizar.",
      note:
        "Google advierte que una exportación de Takeout puede no incluir cambios hechos entre la solicitud y la generación del archivo. Tanto el formato HTML por defecto como JSON funcionan directamente.",
      items: [
        {
          title: "Solicita tu historial de YouTube en Google Takeout",
          description:
            "Abre Google Takeout, desmarca todos los productos y selecciona únicamente YouTube y YouTube Music. En «Todos los datos de YouTube incluidos» deja solo el historial. El HTML por defecto sirve directamente, o cambia a JSON en «Varios formatos» para mayor rapidez.",
        },
        {
          title: "Descarga el archivo ZIP de Takeout",
          description:
            "Cuando Google termine de preparar la exportación, guarda el archivo ZIP en tu dispositivo. Playback Stats lee el ZIP directamente sin descomprimir, o puedes elegir watch-history.json o historial-de-reproducciones.html.",
        },
        {
          title: "Selecciona el ZIP, JSON o HTML aquí",
          description:
            "Elige tu archivo de Takeout en el cuadro de arriba (o en la página principal en español). Todo se procesa dentro de esta pestaña del navegador y nunca sale de tu dispositivo.",
        },
        {
          title: "Explora tus canales principales y tendencias",
          description:
            "Consulta tu ranking de canales más vistos, videos más repetidos, horarios pico y rachas. Puedes filtrar por 2026, últimos 12 meses o historial completo, y excluir YouTube Music en un clic.",
        },
      ],
    },
    rankingSection: {
      eyebrow: "Método de cálculo",
      title: "Cómo se calculan el ranking de canales y videos",
      description:
        "Playback Stats cuenta cada entrada válida con título o URL de video como una reproducción registrada y usa estos campos del archivo para construir tus estadísticas.",
      rules: [
        {
          title: "Ranking de canales",
          source: "subtitles[].name",
          description:
            "Cada reproducción válida con metadatos de canal suma un evento a ese canal. Los canales se ordenan de mayor a menor frecuencia.",
        },
        {
          title: "Ranking de videos repetidos",
          source: "titleUrl",
          description:
            "Las reproducciones con la misma URL de YouTube se agrupan juntas para mantener una identidad estable incluso si cambia el título.",
        },
        {
          title: "Cobertura temporal",
          source: "time",
          description:
            "Las marcas de tiempo válidas definen el rango de fechas, el filtro de 2026, las rachas activas y tus horas de mayor actividad.",
        },
      ],
    },
    limitationsSection: {
      title: "Por qué el ranking puede diferir de lo que recuerdas",
      description:
        "El resultado refleja únicamente los eventos presentes en tu exportación de Google Takeout: no reconstruye actividad que Google no guardó o que se eliminó.",
      items: [
        "Los videos vistos mientras el historial de reproducciones estuvo en pausa no aparecen en la exportación.",
        "El historial borrado manualmente o eliminado por borrado automático (3, 18 o 36 meses) no puede recuperarse.",
        "Las entradas sin subtitles[].name (por ejemplo, videos o canales eliminados) no pueden asignarse a ningún canal.",
        "Las entradas sin titleUrl no permiten agrupar con fiabilidad las repeticiones del mismo video.",
        "Google Takeout no incluye la duración real reproducida de cada video, por lo que el ranking usa número de reproducciones y no minutos vistos.",
      ],
    },
    privacySection: {
      title: "Tu historial permanece en tu dispositivo",
      description:
        "Playback Stats analiza tu archivo de Takeout localmente en tu navegador y conserva solo un resumen ligero durante la sesión actual. El archivo original no se sube a ningún servidor y no necesitas iniciar sesión con Google ni usar claves API.",
    },
    faqSection: {
      eyebrow: "Conviene saber",
      title: "Preguntas frecuentes sobre tus canales más vistos",
      items: [
        {
          question: "¿En qué se diferencia de YouTube Recap 2026?",
          answer:
            "YouTube Recap 2026 resume aproximadamente de enero a noviembre dentro de la app y se activa de forma gradual. Playback Stats analiza tu propio archivo de Google Takeout para mostrarte tus canales principales de 2026 y de todos los años disponibles, incluso si Recap aún no aparece en tu cuenta.",
        },
        {
          question: "¿«Más vistos» significa más horas de reproducción?",
          answer:
            "No. Significa mayor cantidad de reproducciones registradas en tu exportación. Google Takeout no incluye cuántos minutos exactos viste cada video.",
        },
        {
          question: "¿Por qué falta un canal en mi ranking?",
          answer:
            "Algunos registros no incluyen metadatos de canal, sobre todo cuando un video o canal ya no está disponible. Además, los periodos con historial en pausa o borrado automático no se exportan.",
        },
        {
          question: "¿Puedo ver solo videos de YouTube sin YouTube Music?",
          answer:
            "Sí. Google Takeout exporta YouTube y YouTube Music juntos, pero dentro del panel puedes activar el filtro para excluir YouTube Music y ver únicamente tus canales de video.",
        },
        {
          question: "¿Playback Stats sube mi historial a algún servidor?",
          answer:
            "No. El análisis ocurre por completo dentro de tu navegador, sin endpoint de subida, sin inicio de sesión de Google y sin almacenar tu archivo original.",
        },
      ],
    },
    nextSection: {
      title: "Descubre qué canales y videos ves una y otra vez",
      description:
        "Selecciona tu archivo ZIP, JSON o HTML de Google Takeout y genera tu panel privado al instante. Los resultados provienen únicamente del archivo que elijas.",
      primaryCta: "Analizar mi historial de YouTube",
      recapGuideCta: "Solución si no aparece YouTube Recap",
      homeCta: "Volver al inicio en español",
      spotifyCta: "Analizar historial de Spotify",
      jsonGuideCta: "Guía de campos JSON (EN)",
    },
  },

  de: {
    meta: {
      title: "Meistgesehene YouTube-Kanäle anzeigen (2026) | Playback Stats",
      description:
        "Sieh dir deine Top-YouTube-Kanäle für 2026 und deinen gesamten Verlauf an – auch ohne Recap. Google Takeout exportieren und privat im Browser auswerten.",
      ogDescription:
        "Entdecke deine meistgesehenen YouTube-Kanäle und am häufigsten wiederholten Videos für 2026 oder den gesamten Verlauf – lokal im Browser.",
      ogImageAlt: "Anleitung für meistgesehene YouTube-Kanäle",
      twitterDescription:
        "Datenschutzfreundliche Anleitung, um deine Top-YouTube-Kanäle und meistgesehenen Videos per Google Takeout direkt im Browser auszuwerten.",
    },
    structuredData: {
      headline: "Meistgesehene YouTube-Kanäle anzeigen (2026)",
      description:
        "Sieh dir deine Top-YouTube-Kanäle für 2026 und deinen gesamten Wiedergabeverlauf privat mit Google Takeout im Browser an.",
      homeBreadcrumbName: "Playback Stats (Deutsch)",
      pageBreadcrumbName: "Meistgesehene YouTube-Kanäle",
    },
    breadcrumbAriaLabel: "Brotkrümelnavigation",
    homeLabel: "Playback Stats (Deutsch)",
    badge: "YouTube-Verlaufs-Guide",
    h1Prefix: "So siehst du deine",
    h1Highlight: "meistgesehenen YouTube-Kanäle",
    intro:
      "Exportiere deinen YouTube-Wiedergabeverlauf über Google Takeout und zähle genau, wie oft jeder Kanal und jedes Video vorkommt. Playback Stats erstellt deine Top-Kanäle lokal im Browser – ohne Google-Login und ohne Datei-Upload.",
    quickAnswerLabel: "Kurzantwort",
    quickAnswerBeforeJson:
      "Exportiere deinen YouTube-Verlauf über Google Takeout und ziehe die Takeout-ZIP (HTML oder JSON), ",
    quickAnswerMiddle: " oder ",
    quickAnswerAfterHtml:
      " direkt hier hinein. Deine meistgesehenen Kanäle werden nach aufgezeichneten Aufrufen mit Kanalnamen sortiert; wiederholte Videos werden über ihre YouTube-URL gruppiert. Es handelt sich um Häufigkeits-Rankings, nicht um geschätzte Wiedergabeminuten.",
    formatNoticeLabel: "HTML & JSON unterstützt:",
    formatNoticeBody:
      "Die Standard-ZIP von Google Takeout funktioniert sofort (inklusive Wiedergabeverlauf.html). Der Wechsel auf JSON unter „Mehrere Formate“ ist optional – für schnelleres Parsen und exakte UTC-Zeitstempel.",
    openTakeoutLabel: "Google Takeout öffnen",
    seeStepsLabel: "4-Schritte-Anleitung ansehen",
    options: {
      eyebrow: "Die passende Ansicht wählen",
      title: "Einzelne Videos suchen oder ein Kanal-Ranking erstellen",
      description:
        "Je nachdem, ob du nach einem bestimmten Video suchst oder deine Top-YouTuber aus 2026 und allen Jahren vergleichen willst, eignet sich ein anderer Weg.",
      eventCard: {
        title: "Einen einzelnen Eintrag im Verlauf finden",
        description:
          "Nutze den normalen YouTube-Wiedergabeverlauf, um einzelne Videos nach Datum zu suchen oder zu löschen. Wenn dir stattdessen der offizielle Jahresrückblick fehlt, hilft dir unsere Recap-Checkliste weiter.",
        linkLabel: "YouTube Recap wird nicht angezeigt? Zur Lösung",
      },
      rankingCard: {
        title: "Top-Kanäle und wiederholte Videos auswerten",
        description:
          "Für echte Rankings über Hunderte oder Tausende Aufrufe brauchst du deinen Google-Takeout-Export. Playback Stats zählt Kanäle und Videos lokal im Browser, ohne etwas hochzuladen.",
        linkLabel: "Aufbau von watch-history.json ansehen (EN)",
      },
    },
    stepsSection: {
      eyebrow: "Schritt für Schritt",
      title: "So wird aus Google Takeout dein Kanal-Ranking",
      description:
        "In Google Takeout kannst du gezielt festlegen, welche Daten exportiert werden. Wähle nur den YouTube-Verlauf aus, damit das Archiv klein und schnell fertig ist.",
      note:
        "Google weist darauf hin, dass Änderungen zwischen Export-Anforderung und Fertigstellung fehlen können. Sowohl Standard-HTML (Wiedergabeverlauf.html) als auch JSON (watch-history.json) funktionieren direkt.",
      items: [
        {
          title: "YouTube-Verlauf in Google Takeout anfordern",
          description:
            "Öffne Google Takeout, wähle zuerst alle Produkte ab und aktiviere nur „YouTube und YouTube Music“. Lasse unter „Alle YouTube-Daten enthalten“ nur den Verlauf angehakt. Standard-HTML reicht aus; JSON unter „Mehrere Formate“ ist optional schneller.",
        },
        {
          title: "Takeout-ZIP herunterladen",
          description:
            "Sobald Google den Export per E-Mail bereitstellt, lade die ZIP-Datei auf dein Gerät herunter. Playback Stats liest die ZIP-Datei direkt ohne Entpacken – alternativ kannst du watch-history.json oder Wiedergabeverlauf.html auswählen.",
        },
        {
          title: "ZIP, watch-history.json oder HTML auswählen",
          description:
            "Wähle deine Datei oben im Upload-Feld (oder auf der deutschen Startseite) aus. Die Datei wird ausschließlich lokal in diesem Browser-Tab gelesen und nicht an einen Server gesendet.",
        },
        {
          title: "Top-Kanäle, Videos & Muster ansehen",
          description:
            "Vergleiche deine meistgesehenen Kanäle und Videos nach Aufrufzahl und filtere per Klick nach 2026, den letzten 12 Monaten oder dem gesamten Zeitraum – auf Wunsch auch ohne YouTube Music.",
        },
      ],
    },
    rankingSection: {
      eyebrow: "Zählmethode",
      title: "Wie Kanal- und Video-Rankings berechnet werden",
      description:
        "Playback Stats zählt jeden gültigen Verlaufseintrag mit Titel oder Video-URL als ein Wiedergabeereignis und nutzt dafür folgende Felder.",
      rules: [
        {
          title: "Kanal-Ranking",
          source: "subtitles[].name",
          description:
            "Jeder gültige Eintrag mit Kanalnamen zählt als ein Aufruf für diesen Kanal. Sortiert wird absteigend nach der Häufigkeit.",
        },
        {
          title: "Wiederholte Videos",
          source: "titleUrl",
          description:
            "Einträge mit derselben YouTube-URL werden zusammengezählt. Die URL dient als eindeutiger Schlüssel, auch wenn sich Videotitel ändern.",
        },
        {
          title: "Zeitraum & Gewohnheiten",
          source: "time",
          description:
            "Gültige Zeitstempel bestimmen den sichtbaren Datumsbereich, den 2026-Filter, aktive Serien und deine aktivsten Tageszeiten.",
        },
      ],
    },
    limitationsSection: {
      title: "Warum dein Ranking von deiner Erinnerung abweichen kann",
      description:
        "Das Ergebnis wertet ausschließlich Ereignisse aus, die in deinem Takeout-Archiv vorhanden sind – nie gespeicherte oder gelöschte Daten werden nicht erfunden.",
      items: [
        "Videos, die bei pausiertem Wiedergabeverlauf angesehen wurden, fehlen im Export.",
        "Manuell gelöschte oder automatisch entfernte Einträge (z. B. nach 3, 18 oder 36 Monaten) lassen sich nicht wiederherstellen.",
        "Einträge ohne subtitles[].name (häufig bei gelöschten oder privaten Videos) können keinem Kanal zugeordnet werden.",
        "Ohne titleUrl lassen sich wiederholte Aufrufe desselben Videos nicht eindeutig zusammenfassen.",
        "Google Takeout speichert keine verlässliche Wiedergabedauer pro Video – daher basiert das Ranking auf Aufrufzahlen statt auf geschätzten Stunden.",
      ],
    },
    privacySection: {
      title: "Dein Wiedergabeverlauf bleibt auf deinem Gerät",
      description:
        "Playback Stats analysiert deine Takeout-Datei komplett lokal im Browser und hält nur kompakte Dashboard-Daten für die aktuelle Sitzung. Es gibt keinen Upload-Endpunkt, keinen Google-Login und keinen API-Schlüssel.",
    },
    faqSection: {
      eyebrow: "Gut zu wissen",
      title: "FAQ zu meistgesehenen YouTube-Kanälen",
      items: [
        {
          question: "Was ist der Unterschied zum YouTube Recap 2026?",
          answer:
            "Der offizielle YouTube Recap 2026 fasst grob Januar bis November direkt in der YouTube-App zusammen und wird schrittweise ausgerollt. Playback Stats nutzt deinen eigenen Google-Takeout-Export, sodass du deine Top-Kanäle für 2026 und alle Jahre sofort siehst – auch wenn Recap bei dir nicht erscheint.",
        },
        {
          question: "Bedeutet „meistgesehen“ die meisten geschauten Stunden?",
          answer:
            "Nein. Es bedeutet die höchste Anzahl aufgezeichneter Wiedergabeereignisse im Export. Google Takeout enthält keine verlässliche Wiedergabedauer pro Video.",
        },
        {
          question: "Warum fehlt ein Kanal in meinem Ranking?",
          answer:
            "Manche Verlaufseinträge enthalten keine Kanal-Metadaten, etwa wenn ein Video oder Kanal entfernt wurde. Auch Zeiträume mit pausiertem oder automatisch gelöschtem Verlauf tauchen im Export nicht auf.",
        },
        {
          question: "Kann ich YouTube Music aus den Kanal-Statistiken ausblenden?",
          answer:
            "Ja. Google Takeout exportiert YouTube und YouTube Music gemeinsam, aber im Dashboard kannst du per Umschalter YouTube Music ausblenden, um reine Video-Kanäle zu sehen.",
        },
        {
          question: "Lädt Playback Stats meinen YouTube-Verlauf hoch?",
          answer:
            "Nein. Das Auslesen und Auswerten passiert vollständig in deinem Browser-Tab. Es wird weder eine Datei hochgeladen noch eine Verbindung zu deinem Google-Konto hergestellt.",
        },
      ],
    },
    nextSection: {
      title: "Entdecke deine meistgesehenen Kanäle und Videos",
      description:
        "Wähle deine Takeout-ZIP-, JSON- oder HTML-Datei aus und erstelle sofort dein privates Dashboard. Alle Kennzahlen stammen ausschließlich aus deiner eigenen Datei.",
      primaryCta: "YouTube-Verlauf analysieren",
      recapGuideCta: "Hilfe bei fehlendem YouTube Recap",
      homeCta: "Zur deutschen Startseite",
      spotifyCta: "Spotify-Verlauf analysieren",
      jsonGuideCta: "JSON-Felder erklärt (EN)",
    },
  },

  fr: {
    meta: {
      title: "Comment voir vos chaînes YouTube les plus regardées (2026) | Playback Stats",
      description:
        "Découvrez vos chaînes YouTube les plus regardées en 2026 et sur tout votre historique, même sans Recap. Exportez Google Takeout et analysez en local.",
      ogDescription:
        "Classez vos chaînes YouTube favorites et vidéos revues sur 2026 et tout votre historique, en privé dans votre navigateur sans connexion Google.",
      ogImageAlt: "Guide des chaînes YouTube les plus regardées",
      twitterDescription:
        "Méthode privée dans votre navigateur pour classer vos chaînes YouTube les plus regardées à partir de votre export Google Takeout.",
    },
    structuredData: {
      headline: "Comment voir vos chaînes YouTube les plus regardées (2026)",
      description:
        "Consultez vos chaînes YouTube les plus regardées en 2026 et sur tout votre historique grâce à Google Takeout, en privé dans votre navigateur.",
      homeBreadcrumbName: "Playback Stats (Français)",
      pageBreadcrumbName: "Chaînes YouTube les plus regardées",
    },
    breadcrumbAriaLabel: "Fil d’Ariane",
    homeLabel: "Playback Stats (Français)",
    badge: "Guide d’historique YouTube",
    h1Prefix: "Comment voir vos",
    h1Highlight: "chaînes YouTube les plus regardées",
    intro:
      "Exportez votre historique de visionnage YouTube via Google Takeout, puis comptez précisément combien de fois chaque chaîne et chaque vidéo apparaît. Playback Stats calcule ces classements localement dans votre navigateur, sans connecter votre compte Google ni envoyer votre fichier.",
    quickAnswerLabel: "Réponse rapide",
    quickAnswerBeforeJson:
      "Exportez votre historique YouTube depuis Google Takeout et déposez ici l’archive ZIP (HTML ou JSON), ",
    quickAnswerMiddle: " ou ",
    quickAnswerAfterHtml:
      ". Vos chaînes les plus regardées sont classées par nombre de visionnages enregistrés avec nom de chaîne ; les vidéos revues sont regroupées par leur URL YouTube. Il s’agit d’un classement par fréquence réelle, et non par durée estimée.",
    formatNoticeLabel: "HTML & JSON pris en charge :",
    formatNoticeBody:
      "L’archive ZIP par défaut de Google Takeout fonctionne directement (y compris historique-des-vidéos-regardées.html). Passer en JSON dans « Plusieurs formats » reste optionnel pour une lecture plus rapide et des horodatages UTC exacts.",
    openTakeoutLabel: "Ouvrir Google Takeout",
    seeStepsLabel: "Voir le guide en 4 étapes",
    options: {
      eyebrow: "Choisir la bonne méthode",
      title: "Retrouver une vidéo précise ou créer votre classement",
      description:
        "La bonne approche dépend de votre objectif : retrouver un visionnage précis ou comparer vos chaînes favorites sur 2026 et tout votre historique.",
      eventCard: {
        title: "Retrouver un événement précis dans l’historique",
        description:
          "Utilisez l’historique natif de YouTube pour rechercher ou supprimer des vidéos précises par date. Si vous cherchiez plutôt votre récapitulatif annuel officiel, consultez notre guide de dépannage YouTube Recap.",
        linkLabel: "YouTube Recap ne s’affiche pas ? Voir les solutions",
      },
      rankingCard: {
        title: "Classer vos chaînes et vidéos les plus regardées",
        description:
          "Pour agréger des centaines ou des milliers de visionnages, exportez votre historique Google Takeout. Playback Stats regroupe les chaînes et vidéos localement dans cet onglet, sans envoi vers un serveur.",
        linkLabel: "Comprendre les champs de watch-history.json (EN)",
      },
    },
    stepsSection: {
      eyebrow: "Étape par étape",
      title: "Transformer votre export Takeout en classement de chaînes",
      description:
        "Google Takeout permet de ne sélectionner que les données utiles. Gardez uniquement l’historique YouTube pour obtenir une archive légère et rapide à analyser.",
      note:
        "Google précise qu’une archive Takeout peut ne pas refléter les modifications effectuées entre la demande et la création du fichier. Les formats HTML par défaut et JSON fonctionnent tous deux directement.",
      items: [
        {
          title: "Demander votre historique YouTube dans Google Takeout",
          description:
            "Ouvrez Google Takeout, désélectionnez tous les produits, puis cochez uniquement « YouTube et YouTube Music ». Dans « Toutes les données YouTube incluses », ne gardez que l’historique. Le HTML par défaut fonctionne directement ; JSON dans « Plusieurs formats » est optionnel et plus rapide.",
        },
        {
          title: "Télécharger votre archive ZIP Takeout",
          description:
            "Dès que Google vous envoie le lien par e-mail, enregistrez le fichier ZIP sur votre appareil. Playback Stats lit l’archive ZIP directement sans la décompresser, ou vous pouvez choisir watch-history.json ou votre fichier HTML.",
        },
        {
          title: "Sélectionner le ZIP, JSON ou HTML ici",
          description:
            "Importez votre fichier dans l’encadré ci-dessus (ou sur la page d’accueil en français). Le fichier est lu localement dans cet onglet et ne quitte jamais votre appareil.",
        },
        {
          title: "Explorer vos chaînes favorites et tendances",
          description:
            "Consultez vos chaînes les plus regardées, vos vidéos les plus revues, vos séries et vos heures de pointe. Filtrez en un clic sur 2026, les 12 derniers mois ou tout l’historique, avec possibilité d’exclure YouTube Music.",
        },
      ],
    },
    rankingSection: {
      eyebrow: "Méthode de calcul",
      title: "Comment sont calculés les classements de chaînes et vidéos",
      description:
        "Playback Stats compte chaque entrée valide dotée d’un titre ou d’une URL vidéo comme un visionnage enregistré et s’appuie sur les champs suivants.",
      rules: [
        {
          title: "Classement des chaînes",
          source: "subtitles[].name",
          description:
            "Chaque entrée valide contenant le nom de la chaîne ajoute un visionnage à cette chaîne. Les chaînes sont triées par ordre décroissant de fréquence.",
        },
        {
          title: "Vidéos revues",
          source: "titleUrl",
          description:
            "Les entrées partageant la même URL YouTube sont regroupées ensemble afin de conserver un identifiant stable même si le titre change.",
        },
        {
          title: "Période et habitudes",
          source: "time",
          description:
            "Les horodatages valides définissent la plage de dates, le filtre 2026, vos séries actives ainsi que vos jours et heures les plus actifs.",
        },
      ],
    },
    limitationsSection: {
      title: "Pourquoi le classement peut différer de vos souvenirs",
      description:
        "Le résultat reflète uniquement les entrées présentes dans votre export Google Takeout : l’outil n’invente aucune donnée absente ou supprimée.",
      items: [
        "Les vidéos regardées lorsque l’historique était suspendu n’apparaissent pas dans l’export.",
        "Les éléments supprimés manuellement ou effacés automatiquement (après 3, 18 ou 36 mois) ne peuvent pas être reconstitués.",
        "Les entrées sans subtitles[].name (souvent des vidéos ou chaînes supprimées ou privées) ne peuvent pas être attribuées à une chaîne.",
        "Sans titleUrl, les visionnages répétés d’une même vidéo ne peuvent pas être regroupés de façon fiable.",
        "L’export Google Takeout ne contient pas la durée réelle regardée par vidéo : le classement repose donc sur le nombre de vues et non sur des minutes estimées.",
      ],
    },
    privacySection: {
      title: "Votre historique reste sur votre appareil",
      description:
        "Playback Stats lit votre archive Takeout localement dans votre navigateur et ne conserve qu’un résumé compact pour cette session. Le fichier original n’est jamais envoyé à un serveur et aucune connexion Google ni clé API n’est demandée.",
    },
    faqSection: {
      eyebrow: "Bon à savoir",
      title: "FAQ sur les chaînes YouTube les plus regardées",
      items: [
        {
          question: "Quelle est la différence avec YouTube Recap 2026 ?",
          answer:
            "YouTube Recap 2026 résume environ la période janvier–novembre dans l’application YouTube et se déploie progressivement. Playback Stats analyse votre propre export Google Takeout pour afficher vos chaînes favorites sur 2026 et sur toutes vos années d’historique, même si Recap n’apparaît pas encore.",
        },
        {
          question: "« Plus regardées » signifie-t-il le plus d’heures de visionnage ?",
          answer:
            "Non. Cela correspond au nombre le plus élevé de visionnages enregistrés dans votre export. Google Takeout ne fournit pas le temps exact regardé pour chaque vidéo.",
        },
        {
          question: "Pourquoi une chaîne manque-t-elle dans mon classement ?",
          answer:
            "Certaines entrées ne comportent plus de métadonnées de chaîne lorsqu’une vidéo ou une chaîne est supprimée ou privée. Les périodes avec historique suspendu ou suppression automatique ne figurent pas non plus dans l’export.",
        },
        {
          question: "Puis-je exclure YouTube Music du classement des chaînes ?",
          answer:
            "Oui. Google Takeout regroupe YouTube et YouTube Music dans le même export, mais un interrupteur dans le tableau de bord permet de masquer YouTube Music en un clic.",
        },
        {
          question: "Playback Stats envoie-t-il mon historique YouTube sur un serveur ?",
          answer:
            "Non. L’extraction et le calcul s’exécutent entièrement dans votre onglet de navigateur, sans téléversement ni accès à votre compte Google.",
        },
      ],
    },
    nextSection: {
      title: "Découvrez les chaînes et vidéos auxquelles vous revenez le plus",
      description:
        "Sélectionnez votre archive Takeout ZIP, JSON ou HTML pour générer instantanément votre tableau de bord privé à partir de vos propres données.",
      primaryCta: "Analyser mon historique YouTube",
      recapGuideCta: "Aide si YouTube Recap ne s’affiche pas",
      homeCta: "Retour à l’accueil en français",
      spotifyCta: "Analyser mon historique Spotify",
      jsonGuideCta: "Guide des champs JSON (EN)",
    },
  },
}

export const recapNotShowingGuides: Record<LocalizedGuideLocale, RecapNotShowingGuideContent> = {
  ja: {
    meta: {
      title: "YouTube ハイライトが見れない・出ない対処法（2026） | Playback Stats",
      description:
        "2026年の YouTube ハイライト（Recap）が見れない・表示されない原因と対処法を解説。段階的な配信やアプリ更新の確認に加え、Google Takeout でよく見るチャンネルや一番見た動画をブラウザ内だけで今すぐ確認する手順も紹介します。",
      ogDescription:
        "YouTube ハイライト（Recap）が表示されない4つの原因と確認手順。Google Takeout を使えば、よく見るチャンネルや視聴ランキングをブラウザ内だけで今すぐ確認できます。",
      ogImageAlt: "YouTube ハイライト対処法ガイド",
      twitterDescription:
        "2026年 YouTube ハイライトが見れない時のチェックリストと、ログイン不要で視聴ランキングを確認できるローカル分析手順。",
    },
    structuredData: {
      headline: "YouTube ハイライトが見れない・出ない対処法（2026）",
      description:
        "2026年の YouTube ハイライトが見れない原因と対処法、Google Takeout を使ったローカル分析手順を解説。",
      homeBreadcrumbName: "Playback Stats（日本語）",
      pageBreadcrumbName: "YouTube ハイライト対処法",
    },
    breadcrumbAriaLabel: "パンくずリスト",
    homeLabel: "Playback Stats（日本語）",
    badge: "YouTube ハイライト 2026 トラブル対処法",
    h1Prefix: "YouTube ハイライトが",
    h1Highlight: "見れない・出ない",
    h1Suffix: "時の対処法と視聴ランキング確認",
    intro:
      "2026年の YouTube ハイライト（YouTube Recap / リキャップ）が表示されない場合は、まず下の4つの公式チェック項目を確認してください。配信を待たずに今すぐ振り返りたい場合や、全期間のよく見るチャンネル・一番見た動画を詳しく知りたい場合は、Google Takeout の履歴をブラウザ内だけで安全に集計できます。",
    fastestFixLabel: "最短の確認手順",
    fastestFixBeforeCode:
      "配信を待たずに 2026 年・全期間のよく見るチャンネルや一番見た動画を確認したい場合は、Google Takeout の ZIP（初期設定の再生履歴.html / JSON 両対応）をそのままブラウザ内で集計できます。公式ハイライト自体は YouTube アプリを最新版へ更新し、マイページや ",
    fastestFixAfterCode: " から順次反映されます。",
    primaryCta: "2026年の視聴履歴を分析する",
    openTakeoutLabel: "Google Takeout を開く",
    causesSection: {
      eyebrow: "表示されない原因",
      title: "2026年 YouTube ハイライトが見れない 4 つの主な理由",
      checks: [
        {
          title: "段階的な順次配信（タイムラグ）",
          description:
            "YouTube の年間ハイライトは全アカウントへ一斉に届くのではなく、数日かけて段階的に配信されます。バナーが出ていない場合でも、ブラウザやアプリから youtube.com/recap を直接開いて反映済みか確認してみてください。",
        },
        {
          title: "YouTube アプリのバージョンが古い",
          description:
            "古いバージョンのモバイルアプリではハイライトのカードが表示されないことがあります。App Store または Google Play で YouTube を最新化し、アプリを再起動して右下の「マイページ」タブを確認します。",
        },
        {
          title: "再生履歴の一時停止・自動削除設定",
          description:
            "対象期間（おおむね1月〜11月）に YouTube の再生履歴を一時停止していたり、「3か月で自動削除」に設定していたりすると、公式ハイライトを生成するのに十分な視聴データが不足して表示されないことがあります。",
        },
        {
          title: "アカウント種別や利用条件の制限",
          description:
            "保護者による管理対象アカウント、13歳未満のアカウント、シークレットモードでの視聴、一部のブランドアカウントや組織管理の Google アカウントは年間ハイライトの対象外になる場合があります。",
        },
      ],
    },
    compareSection: {
      eyebrow: "違いを比較",
      title: "YouTube ハイライト 2026 と Playback Stats の比較",
      description:
        "どちらも視聴履歴の振り返りに役立ちますが、データの扱い方が異なります。公式のまとめカードを楽しみたい場合は YouTube ハイライト、年間や全期間のよく見るチャンネル数・時間帯リズムを自分のタイミングで詳しく調べたい場合は Playback Stats が適しています。",
      tableAriaLabel: "YouTube ハイライト 2026 と Playback Stats の比較表",
      headers: {
        dimension: "項目",
        recap: "YouTube ハイライト 2026",
        playback: "Playback Stats（Takeout）",
      },
      rows: [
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
      ],
    },
    stepsSection: {
      eyebrow: "自分で振り返る手順",
      title: "よく見るチャンネル・視聴ランキングを確認する 3 ステップ",
      items: [
        {
          title: "Google Takeout で履歴を出力",
          description:
            "Google データ エクスポートを開き、「選択をすべて解除」→「YouTube と YouTube Music」を選択。「履歴」だけを残して作成します。初期設定の HTML のままでもそのまま分析でき、「複数の形式」で JSON に切り替えるとより高速・正確なタイムゾーンで処理できます。",
        },
        {
          title: "届いた ZIP ファイルを保存",
          description:
            "エクスポート完了メールから ZIP ファイルを端末に保存します。ZIP のまま読み込めるほか、解凍して履歴フォルダ内の watch-history.json や再生履歴.html を使っても構いません。",
        },
        {
          title: "Playback Stats でそのまま集計",
          description:
            "Playback Stats に Takeout の ZIP、JSON、または HTML を読み込むと、ブラウザ内で即座に解析され、2026年のよく見るチャンネルや一番見た動画のダッシュボードが開きます。",
        },
      ],
    },
    limitsSection: {
      title: "Google Takeout データでわかること・わからないこと",
      description:
        "Playback Stats はエクスポート内の再生記録のみを正確に集計します。データに含まれない総視聴時間を推測して水増ししたり、削除済みの履歴を補完したりすることはありません。",
      items: [
        "Google Takeout には再生日時・動画タイトル・URL・チャンネル名が記録されますが、各動画の正確な視聴分数（総視聴時間）は含まれません。",
        "削除済み項目、シークレットモードでの再生、再生履歴を一時停止していた期間の記録はエクスポートに含まれません。",
        "読み込み・広告除外・グラフ作成はすべてブラウザタブ内で完結し、Google ログインや外部サーバー保存は一切ありません。",
      ],
    },
    faqSection: {
      eyebrow: "よくある質問",
      title: "YouTube ハイライト 2026 FAQ",
      items: [
        {
          question: "youtube.com/recap を開いてもハイライトが表示されない理由は？",
          answer:
            "最も多い原因は、アカウントへの段階的配信がまだ届いていないケースです。そのほか、YouTube アプリが未更新、再生履歴の一時停止や3か月自動削除設定、ブランドアカウントや管理対象アカウントの利用などが該当します。",
        },
        {
          question: "ハイライトを待たずに 2026 年のよく見るチャンネルを確認できますか？",
          answer:
            "はい。Google Takeout（Google データ エクスポート）から YouTube の再生履歴 ZIP（初期設定の再生履歴.html または JSON）を出力して Playback Stats に読み込めば、公式ハイライトを待たずに 2026 年や全期間のチャンネルランキング・一番見た動画を確認できます。",
        },
        {
          question: "再生履歴を一時停止・自動削除していた期間は復元できますか？",
          answer:
            "いいえ。Google に保存されなかった期間や自動削除済みの履歴は、公式ハイライトでも Google Takeout でも復元できません。Playback Stats はエクスポート内に残っている有効な視聴記録をすべて正確に集計します。",
        },
        {
          question: "iPhone や Android のスマホだけでも使えますか？",
          answer:
            "はい。スマホのブラウザから Google Takeout を作成し、ダウンロードした .zip・再生履歴.html・watch-history.json をそのまま Playback Stats で選択できます。ファイルが手元にない場合は、上のサンプルボタンからスマホでも即座に画面を体験できます。",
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
      ],
    },
    relatedSection: {
      badge: "100% ブラウザ内ローカル分析",
      title: "今すぐ自分のよく見るチャンネル・一番見た動画を確認する",
      description:
        "Google Takeout の ZIP（解凍不要）・再生履歴.html・watch-history.json をお持ちなら、そのまま読み込むだけで 2026 年の視聴ダッシュボードとシェア用カードをローカル生成できます。",
      primaryCta: "2026年の視聴履歴を分析する",
      channelsGuideCta: "よく視聴したチャンネル確認ガイド",
      homeCta: "日本語トップページへ戻る",
      spotifyCta: "Spotify 再生履歴を分析",
    },
  },

  es: {
    meta: {
      title: "¿No te aparece YouTube Recap 2026? Soluciones y alternativa | Playback Stats",
      description:
        "Soluciona por qué no sale YouTube Recap 2026 (despliegue gradual, app antigua o historial pausado) o ve tus canales principales con Google Takeout.",
      ogDescription:
        "Revisa por qué YouTube dice que no hay resumen disponible en 2026 y consulta tus canales más vistos al instante desde Google Takeout.",
      ogImageAlt: "Guía cuando YouTube Recap no aparece",
      twitterDescription:
        "Lista de verificación si no te sale YouTube Recap 2026, más una alternativa privada en tu navegador con Google Takeout.",
    },
    structuredData: {
      headline: "¿No te aparece YouTube Recap 2026? Soluciones y alternativa",
      description:
        "Soluciona por qué no aparece YouTube Recap 2026 o exporta Google Takeout para ver tus canales principales en tu navegador.",
      homeBreadcrumbName: "Playback Stats (Español)",
      pageBreadcrumbName: "YouTube Recap no aparece",
    },
    breadcrumbAriaLabel: "Ruta de navegación",
    homeLabel: "Playback Stats (Español)",
    badge: "Solución YouTube Recap 2026",
    h1Prefix: "¿YouTube Recap",
    h1Highlight: "no te aparece",
    h1Suffix: "? Soluciones y alternativa completa",
    intro:
      "Si el resumen anual de YouTube 2026 no te sale o muestra «No hay resumen disponible», empieza revisando las cuatro comprobaciones oficiales de abajo. Si no quieres esperar al despliegue gradual —o quieres tu historial completo de todos los años— puedes analizar tu exportación de Google Takeout de forma privada en tu navegador.",
    fastestFixLabel: "Solución más rápida",
    fastestFixBeforeCode:
      "Si tu YouTube Recap 2026 sigue sin cargar —o quieres ver conteos exactos de canales y videos repetidos de todos tus años— exporta tu historial con Google Takeout y analízalo localmente en Playback Stats. Para el resumen oficial, actualiza la app de YouTube, abre la pestaña Tú o vuelve a probar ",
    fastestFixAfterCode: " a medida que avanza el lanzamiento.",
    primaryCta: "Analizar mi historial de 2026",
    openTakeoutLabel: "Abrir Google Takeout",
    causesSection: {
      eyebrow: "Por qué ocurre",
      title: "4 motivos por los que no te sale YouTube Recap 2026",
      checks: [
        {
          title: "Lanzamiento gradual por regiones y cuentas",
          description:
            "YouTube activa las tarjetas anuales de Recap por oleadas durante varios días. Aunque ya haya salido para otros usuarios, prueba a abrir youtube.com/recap directamente para comprobar si ya está habilitado en tu cuenta.",
        },
        {
          title: "Aplicación de YouTube desactualizada",
          description:
            "Los banners de Recap no aparecen en versiones antiguas de la app móvil. Actualiza YouTube en App Store o Google Play, reinicia la app y revisa la pestaña «Tú» en la esquina inferior.",
        },
        {
          title: "Historial de reproducciones en pausa o con borrado automático",
          description:
            "Si tu historial de YouTube estuvo pausado o configurado para borrarse automáticamente cada 3 meses durante el año (aproximadamente de enero a noviembre), es posible que YouTube no tenga suficientes registros para generar tu Recap.",
        },
        {
          title: "Restricciones de tipo de cuenta",
          description:
            "Las cuentas supervisadas, de menores de 13 años, la navegación en modo incógnito y ciertas cuentas de marca o gestionadas por trabajo o escuela no reciben tarjetas de Recap personalizadas.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Comparativa",
      title: "YouTube Recap 2026 frente a Playback Stats",
      description:
        "Ambas herramientas responden preguntas parecidas desde fuentes distintas. Usa YouTube Recap para las tarjetas oficiales y Playback Stats cuando quieras rankings de canales, videos repetidos y tendencias de varios años bajo demanda.",
      tableAriaLabel: "Comparación entre YouTube Recap 2026 y Playback Stats",
      headers: {
        dimension: "Característica",
        recap: "YouTube Recap 2026",
        playback: "Playback Stats (Takeout)",
      },
      rows: [
        {
          dimension: "Disponibilidad",
          recap: "Lanzamiento gradual en diciembre; visible solo durante unas semanas",
          playback: "Disponible cualquier día del año en cuanto exportas Takeout",
        },
        {
          dimension: "Rango temporal",
          recap: "Principalmente de enero a noviembre del año en curso",
          playback: "Todo tu historial de Takeout más filtros de 2026, últimos 12 meses y por año",
        },
        {
          dimension: "Canales y videos repetidos",
          recap: "Tarjetas resumidas con algunos creadores y temáticas destacadas",
          playback: "Rankings completos por frecuencia de canales, videos repetidos, rachas y horas pico",
        },
        {
          dimension: "Cuenta y privacidad",
          recap: "Generado dentro de tu sesión iniciada de Google / YouTube",
          playback: "Sin inicio de sesión, sin clave API y sin subir archivos: todo ocurre en tu navegador",
        },
      ],
    },
    stepsSection: {
      eyebrow: "Crea tu propio resumen",
      title: "Mira tus canales principales de YouTube en 3 pasos",
      items: [
        {
          title: "Exporta tu historial en Google Takeout",
          description:
            "Abre Google Takeout, desmarca todos los productos, selecciona YouTube y YouTube Music y deja marcado solo el historial para que el archivo sea rápido de generar.",
        },
        {
          title: "Descarga el ZIP de Takeout",
          description:
            "Cuando Google envíe el enlace de descarga, guarda el ZIP en tu móvil o PC. El formato HTML por defecto funciona directamente, o puedes elegir JSON para un análisis más rápido y marcas de tiempo UTC exactas.",
        },
        {
          title: "Ábrelo en local con Playback Stats",
          description:
            "Selecciona el ZIP de Takeout, watch-history.json o historial-de-reproducciones.html en Playback Stats. Tu navegador lo procesa al instante y abre tu panel de canales más vistos.",
        },
      ],
    },
    limitsSection: {
      title: "Límites reales de los datos de Google Takeout",
      description:
        "Playback Stats analiza únicamente las reproducciones registradas en tu archivo exportado: nunca inventa minutos vistos ni recupera historial borrado.",
      items: [
        "Google Takeout guarda fechas, títulos, URLs y nombres de canal, pero no una duración exacta de reproducción por video.",
        "Los elementos borrados, las sesiones de incógnito y los periodos con el historial pausado no figuran en la exportación.",
        "Todo el proceso se ejecuta en tu navegador: sin iniciar sesión con Google, sin claves API y sin servidores externos.",
      ],
    },
    faqSection: {
      eyebrow: "Conviene saber",
      title: "Preguntas frecuentes sobre YouTube Recap 2026",
      items: [
        {
          question: "¿Por qué youtube.com/recap dice «No hay resumen disponible»?",
          answer:
            "Las causas más frecuentes son un despliegue gradual que aún no llega a tu cuenta, una versión antigua de la app de YouTube, el historial en pausa o con borrado automático cada 3 meses, o una cuenta de marca o administrada.",
        },
        {
          question: "¿Puedo ver mis canales principales de 2026 sin esperar a Recap?",
          answer:
            "Sí. Al exportar tu historial de YouTube mediante Google Takeout, Playback Stats calcula tus canales más vistos y videos repetidos directamente en tu navegador sin esperar al banner oficial.",
        },
        {
          question: "Si tenía el historial en pausa o borrado, ¿Google Takeout lo recupera?",
          answer:
            "No. Ni YouTube Recap ni Playback Stats pueden reconstruir actividad que Google no guardó o ya borró. Playback Stats analiza todos los registros válidos que siguen presentes en tu archivo.",
        },
        {
          question: "¿Funciona en iPhone y Android?",
          answer:
            "Sí. Puedes solicitar el ZIP de Takeout desde el navegador móvil y elegir el archivo descargado directamente en Playback Stats, aunque los archivos de varios años se procesan más rápido en PC.",
        },
        {
          question: "¿También incluye el historial de YouTube Music?",
          answer:
            "Google Takeout exporta YouTube y YouTube Music bajo el mismo producto. En el panel puedes activar el filtro para excluir YouTube Music y revisar solo tus videos.",
        },
        {
          question: "¿Playback Stats sube mi historial de YouTube a internet?",
          answer:
            "No. La lectura del archivo y la creación de gráficos ocurren al 100 % dentro de tu pestaña del navegador, sin subir nada a ningún servidor.",
        },
      ],
    },
    relatedSection: {
      badge: "Análisis 100 % local en tu navegador",
      title: "Consulta ahora tus canales más vistos y videos repetidos",
      description:
        "¿Ya tienes tu ZIP de Takeout o watch-history.json? Ábrelo en local para generar tu panel de 2026 y tu tarjeta compartible.",
      primaryCta: "Analizar mi historial de 2026",
      channelsGuideCta: "Guía de canales más vistos",
      homeCta: "Volver al inicio en español",
      spotifyCta: "Analizar historial de Spotify",
    },
  },

  de: {
    meta: {
      title: "YouTube Recap 2026 wird nicht angezeigt? Lösungen & Alternative | Playback Stats",
      description:
        "Behebe fehlenden YouTube Recap 2026 (Rollout, veraltete App oder pausierter Verlauf) oder prüfe deine Top-Kanäle sofort lokal mit Google Takeout.",
      ogDescription:
        "Prüfe, warum dein YouTube Recap 2026 nicht verfügbar ist – und sieh dir deine Top-Kanäle und meistgesehenen Videos sofort per Google Takeout an.",
      ogImageAlt: "Hilfe wenn YouTube Recap nicht angezeigt wird",
      twitterDescription:
        "Checkliste bei fehlendem YouTube Recap 2026 plus datenschutzfreundliche Auswertung deiner Top-Kanäle direkt im Browser.",
    },
    structuredData: {
      headline: "YouTube Recap 2026 wird nicht angezeigt? Lösungen & Alternative",
      description:
        "Lösungen für fehlenden YouTube Recap 2026 und sofortige lokale Auswertung deiner Top-Kanäle mit Google Takeout.",
      homeBreadcrumbName: "Playback Stats (Deutsch)",
      pageBreadcrumbName: "YouTube Recap wird nicht angezeigt",
    },
    breadcrumbAriaLabel: "Brotkrümelnavigation",
    homeLabel: "Playback Stats (Deutsch)",
    badge: "YouTube Recap 2026 Fehlerbehebung",
    h1Prefix: "YouTube Recap",
    h1Highlight: "wird nicht angezeigt",
    h1Suffix: "? Lösungen & Alternative",
    intro:
      "Wenn dein YouTube Recap 2026 (Jahresrückblick) fehlt oder „Kein Recap verfügbar“ meldet, gehe zuerst die vier offiziellen Prüfpunkte unten durch. Wenn du nicht auf den schrittweisen Rollout warten willst – oder deine Top-Kanäle aus allen Jahren sehen möchtest – kannst du deinen Google-Takeout-Export privat im Browser auswerten.",
    fastestFixLabel: "Schnellste Lösung",
    fastestFixBeforeCode:
      "Wenn dein YouTube Recap 2026 weiter nicht lädt – oder du exakte Aufrufzahlen für Kanäle und wiederholte Videos über alle Jahre willst – exportiere deinen Verlauf über Google Takeout und analysiere ihn lokal mit Playback Stats. Den offiziellen Rückblick findest du nach dem App-Update im Tab „Mein YouTube“ oder unter ",
    fastestFixAfterCode: ", sobald die Rollout-Welle dein Konto erreicht.",
    primaryCta: "Verlauf 2026 jetzt analysieren",
    openTakeoutLabel: "Google Takeout öffnen",
    causesSection: {
      eyebrow: "Häufige Ursachen",
      title: "4 Gründe, warum dein YouTube Recap 2026 fehlt",
      checks: [
        {
          title: "Schrittweiser Rollout in Wellen",
          description:
            "YouTube schaltet den Jahresrückblick nicht weltweit in derselben Stunde frei, sondern über mehrere Tage hinweg. Öffne youtube.com/recap direkt im Browser oder in der App, um zu prüfen, ob dein Konto schon freigeschaltet wurde.",
        },
        {
          title: "Veraltete YouTube-App",
          description:
            "Auf älteren mobilen App-Versionen werden Recap-Banner oft nicht angezeigt. Aktualisiere YouTube im App Store oder Google Play Store, starte die App neu und öffne unten den Tab „Mein YouTube“.",
        },
        {
          title: "Pausierter oder automatisch gelöschter Verlauf",
          description:
            "War dein YouTube-Wiedergabeverlauf im Erfassungszeitraum (etwa Januar bis November) pausiert oder auf automatisches Löschen nach 3 Monaten gestellt, fehlen YouTube oft genug Daten für einen persönlichen Recap.",
        },
        {
          title: "Einschränkungen beim Kontotyp",
          description:
            "Konten mit Elternaufsicht, Konten unter 13 Jahren, Inkognito-Wiedergaben sowie bestimmte Marken-, Schul- oder Arbeitskonten erhalten keinen personalisierten Jahresrückblick.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Im Vergleich",
      title: "YouTube Recap 2026 vs. Playback Stats",
      description:
        "Beide Ansätze beantworten ähnliche Fragen aus unterschiedlichen Datenquellen. Nutze YouTube Recap für offizielle Story-Karten und Playback Stats für vollständige Kanal-Rankings, wiederholte Videos und Mehrjahres-Trends jederzeit auf Abruf.",
      tableAriaLabel: "Vergleich zwischen YouTube Recap 2026 und Playback Stats",
      headers: {
        dimension: "Merkmal",
        recap: "YouTube Recap 2026",
        playback: "Playback Stats (Takeout)",
      },
      rows: [
        {
          dimension: "Verfügbarkeit",
          recap: "Stufenweiser Rollout im Dezember; nur wenige Wochen sichtbar",
          playback: "An jedem Tag des Jahres nutzbar, sobald du Takeout exportierst",
        },
        {
          dimension: "Zeitraum",
          recap: "Vor allem Januar bis November des laufenden Jahres",
          playback: "Gesamtes Takeout-Archiv plus Filter für 2026, letzte 12 Monate und einzelne Jahre",
        },
        {
          dimension: "Top-Kanäle & Videos",
          recap: "Kuratierte Highlight-Karten zu ausgewählten Creatorn und Themen",
          playback: "Vollständige Häufigkeits-Rankings für Kanäle, wiederholte Videos, Serien und Spitzenzeiten",
        },
        {
          dimension: "Konto & Datenschutz",
          recap: "Direkt im angemeldeten Google-/YouTube-Konto erstellt",
          playback: "Kein Google-Login, kein API-Schlüssel und kein Upload – läuft komplett im Browser",
        },
      ],
    },
    stepsSection: {
      eyebrow: "Eigenen Rückblick erstellen",
      title: "Deine Top-YouTube-Kanäle in 3 Schritten prüfen",
      items: [
        {
          title: "YouTube-Verlauf in Google Takeout exportieren",
          description:
            "Öffne Google Takeout, wähle alle Produkte ab, aktiviere „YouTube und YouTube Music“ und lasse nur den Verlauf angehakt, damit die Datei kompakt bleibt.",
        },
        {
          title: "Takeout-ZIP herunterladen",
          description:
            "Speichere die fertige ZIP-Datei auf Smartphone oder PC. Das Standard-HTML funktioniert sofort, oder du wählst optional JSON für schnelleres Parsen und exakte UTC-Zeitstempel.",
        },
        {
          title: "Lokal in Playback Stats öffnen",
          description:
            "Wähle die Takeout-ZIP, watch-history.json oder Wiedergabeverlauf.html in Playback Stats. Dein Browser wertet die Datei direkt lokal aus und zeigt sofort deine Top-Kanäle.",
        },
      ],
    },
    limitsSection: {
      title: "Ehrliche Grenzen von Google-Takeout-Daten",
      description:
        "Playback Stats wertet ausschließlich die aufgezeichneten Wiedergaben in deiner Exportdatei aus – es erfindet keine geschätzte Wiedergabezeit und ergänzt keine gelöschten Daten.",
      items: [
        "Google Takeout speichert Zeitstempel, Titel, URLs und Kanalnamen, aber keine verlässlichen Wiedergabeminuten pro Video.",
        "Gelöschte Einträge, Inkognito-Aufrufe und Zeiträume mit pausiertem Verlauf fehlen im Export.",
        "Alles bleibt in deinem Browser-Tab – ohne Google-Login, API-Schlüssel oder Server-Speicherung.",
      ],
    },
    faqSection: {
      eyebrow: "Gut zu wissen",
      title: "YouTube Recap 2026 FAQ",
      items: [
        {
          question: "Warum zeigt youtube.com/recap „Kein Recap verfügbar“ an?",
          answer:
            "Die häufigsten Gründe sind der gestaffelte Rollout, eine veraltete YouTube-App, ein pausierter oder automatisch nach 3 Monaten gelöschter Wiedergabeverlauf sowie Marken- oder verwaltete Konten.",
        },
        {
          question: "Kann ich meine Top-Kanäle 2026 auch ohne Recap sehen?",
          answer:
            "Ja. Mit einem Export deines YouTube-Wiedergabeverlaufs über Google Takeout berechnet Playback Stats deine meistgesehenen Kanäle und Videos sofort lokal im Browser.",
        },
        {
          question: "Kann Google Takeout pausierten oder gelöschten Verlauf wiederherstellen?",
          answer:
            "Nein. Weder YouTube Recap noch Playback Stats können Aktivitäten rekonstruieren, die Google nie gespeichert oder bereits gelöscht hat. Ausgewertet werden alle noch vorhandenen Einträge im Archiv.",
        },
        {
          question: "Funktioniert Playback Stats auf iPhone und Android?",
          answer:
            "Ja. Du kannst den Takeout-Export im mobilen Browser anfordern und die ZIP-, JSON- oder HTML-Datei direkt auswählen; sehr große Archive über mehrere Jahre laufen am Desktop spürbar schneller.",
        },
        {
          question: "Funktioniert das auch mit YouTube Music?",
          answer:
            "Google Takeout exportiert YouTube und YouTube Music zusammen. Im Dashboard kannst du YouTube Music per Schalter ausblenden, um reine Video-Kanäle zu betrachten.",
        },
        {
          question: "Lädt Playback Stats meinen Wiedergabeverlauf auf einen Server?",
          answer:
            "Nein. Einlesen, Filtern und Diagramm-Erstellung laufen zu 100 % lokal in deinem Browser-Tab.",
        },
      ],
    },
    relatedSection: {
      badge: "100 % lokale Analyse im Browser",
      title: "Sieh dir jetzt deine Top-Kanäle und wiederholten Videos an",
      description:
        "Hast du deine Takeout-ZIP oder watch-history.json schon bereit? Öffne sie lokal für dein 2026-Dashboard und deine teilbare DNA-Karte.",
      primaryCta: "Verlauf 2026 analysieren",
      channelsGuideCta: "Guide: Meistgesehene Kanäle",
      homeCta: "Zur deutschen Startseite",
      spotifyCta: "Spotify-Verlauf analysieren",
    },
  },

  fr: {
    meta: {
      title: "YouTube Recap 2026 ne s’affiche pas ? Solutions & alternative | Playback Stats",
      description:
        "Corrigez un YouTube Recap 2026 absent (déploiement progressif, app obsolète ou historique en pause) ou classez vos chaînes en local avec Google Takeout.",
      ogDescription:
        "Comprenez pourquoi YouTube affiche aucun récapitulatif disponible en 2026 et consultez vos chaînes favorites immédiatement depuis Google Takeout.",
      ogImageAlt: "Guide lorsque YouTube Recap ne s’affiche pas",
      twitterDescription:
        "Liste de vérification si YouTube Recap 2026 est introuvable, plus une alternative privée dans votre navigateur avec Google Takeout.",
    },
    structuredData: {
      headline: "YouTube Recap 2026 ne s’affiche pas ? Solutions & alternative",
      description:
        "Solutions lorsque YouTube Recap 2026 ne s’affiche pas et alternative locale via Google Takeout pour voir vos chaînes les plus regardées.",
      homeBreadcrumbName: "Playback Stats (Français)",
      pageBreadcrumbName: "YouTube Recap ne s’affiche pas",
    },
    breadcrumbAriaLabel: "Fil d’Ariane",
    homeLabel: "Playback Stats (Français)",
    badge: "Dépannage YouTube Recap 2026",
    h1Prefix: "YouTube Recap",
    h1Highlight: "ne s’affiche pas",
    h1Suffix: " ? Solutions & alternative",
    intro:
      "Si votre récapitulatif annuel YouTube 2026 n’apparaît pas ou indique « Aucun récapitulatif disponible », commencez par les quatre vérifications officielles ci-dessous. Si vous ne souhaitez pas attendre le déploiement progressif — ou si vous voulez vos chaînes favorites sur toutes vos années — vous pouvez analyser votre export Google Takeout en privé dans votre navigateur.",
    fastestFixLabel: "Solution la plus rapide",
    fastestFixBeforeCode:
      "Si votre YouTube Recap 2026 refuse toujours de s’afficher — ou si vous voulez le détail de vos chaînes favorites et vidéos revues sur plusieurs années — exportez votre historique avec Google Takeout et analysez-le localement sur Playback Stats. Pour le récapitulatif officiel, mettez l’app YouTube à jour, ouvrez l’onglet Vous ou vérifiez ",
    fastestFixAfterCode: " à mesure que le déploiement progresse.",
    primaryCta: "Analyser mon historique 2026",
    openTakeoutLabel: "Ouvrir Google Takeout",
    causesSection: {
      eyebrow: "Causes fréquentes",
      title: "4 raisons pour lesquelles YouTube Recap 2026 ne s’affiche pas",
      checks: [
        {
          title: "Déploiement progressif par vagues",
          description:
            "YouTube active le récapitulatif annuel par vagues sur plusieurs jours. Même si d’autres utilisateurs l’ont déjà reçu, ouvrez youtube.com/recap directement pour vérifier si votre compte est débloqué.",
        },
        {
          title: "Application YouTube non mise à jour",
          description:
            "Les bannières Recap n’apparaissent pas sur les anciennes versions mobiles. Mettez YouTube à jour depuis l’App Store ou Google Play, redémarrez l’application et ouvrez l’onglet « Vous » en bas.",
        },
        {
          title: "Historique en pause ou suppression automatique",
          description:
            "Si votre historique YouTube était suspendu ou réglé sur une suppression automatique tous les 3 mois entre janvier et novembre, YouTube peut manquer de données pour générer votre récapitulatif.",
        },
        {
          title: "Restrictions liées au type de compte",
          description:
            "Les comptes supervisés, les comptes de moins de 13 ans, la navigation privée ainsi que certains comptes de marque, scolaires ou professionnels ne reçoivent pas de cartes Recap personnalisées.",
        },
      ],
    },
    compareSection: {
      eyebrow: "Comparatif",
      title: "YouTube Recap 2026 vs Playback Stats",
      description:
        "Les deux approches répondent à des questions proches à partir de sources différentes. Utilisez YouTube Recap pour les cartes officielles, et Playback Stats pour obtenir à tout moment vos classements de chaînes, vidéos revues et tendances sur plusieurs années.",
      tableAriaLabel: "Comparaison entre YouTube Recap 2026 et Playback Stats",
      headers: {
        dimension: "Critère",
        recap: "YouTube Recap 2026",
        playback: "Playback Stats (Takeout)",
      },
      rows: [
        {
          dimension: "Disponibilité",
          recap: "Déploiement progressif en décembre ; visible quelques semaines seulement",
          playback: "Disponible toute l’année dès que vous exportez votre archive Takeout",
        },
        {
          dimension: "Période couverte",
          recap: "Principalement janvier à novembre de l’année en cours",
          playback: "Tout l’historique Takeout avec filtres 2026, 12 derniers mois et par année",
        },
        {
          dimension: "Chaînes & vidéos revues",
          recap: "Cartes éditoriales mettant en avant quelques créateurs et thèmes",
          playback: "Classements complets par fréquence des chaînes, vidéos revues, séries et heures de pointe",
        },
        {
          dimension: "Compte & vie privée",
          recap: "Généré au sein de votre compte Google / YouTube connecté",
          playback: "Sans connexion Google, clé API ni envoi de fichier — 100 % local dans votre navigateur",
        },
      ],
    },
    stepsSection: {
      eyebrow: "Créer votre propre récap",
      title: "Voir vos chaînes YouTube favorites en 3 étapes",
      items: [
        {
          title: "Exporter votre historique via Google Takeout",
          description:
            "Ouvrez Google Takeout, désélectionnez tous les produits, choisissez YouTube et YouTube Music et laissez uniquement l’historique coché pour garder une archive compacte.",
        },
        {
          title: "Télécharger l’archive ZIP Takeout",
          description:
            "Dès réception du lien par e-mail, enregistrez le ZIP sur votre téléphone ou ordinateur. Le HTML par défaut fonctionne directement, ou choisissez JSON pour une analyse plus rapide et des dates UTC exactes.",
        },
        {
          title: "L’ouvrir localement dans Playback Stats",
          description:
            "Sélectionnez le ZIP Takeout, watch-history.json ou votre historique HTML sur Playback Stats. Votre navigateur l’analyse immédiatement et ouvre votre tableau de bord de chaînes favorites.",
        },
      ],
    },
    limitsSection: {
      title: "Limites transparentes des données Google Takeout",
      description:
        "Playback Stats mesure uniquement les visionnages présents dans votre fichier exporté : il n’invente aucune durée de visionnage et ne récupère pas l’historique supprimé.",
      items: [
        "Google Takeout enregistre les dates, titres, URLs et noms de chaînes, mais pas de durée fiable en minutes par vidéo.",
        "Les éléments supprimés, les sessions en navigation privée et les périodes où l’historique était suspendu n’apparaissent pas dans l’export.",
        "Tout se déroule dans votre onglet : aucune connexion Google, aucune clé API et aucun stockage serveur.",
      ],
    },
    faqSection: {
      eyebrow: "Bon à savoir",
      title: "FAQ YouTube Recap 2026",
      items: [
        {
          question: "Pourquoi youtube.com/recap affiche-t-il « Aucun récapitulatif disponible » ?",
          answer:
            "Les causes les plus fréquentes sont un déploiement progressif qui n’a pas encore atteint votre compte, une application YouTube non à jour, un historique suspendu ou effacé tous les 3 mois, ou un compte de marque ou géré.",
        },
        {
          question: "Puis-je voir mes chaînes favorites 2026 sans attendre Recap ?",
          answer:
            "Oui. En exportant votre historique YouTube via Google Takeout, Playback Stats classe immédiatement vos chaînes les plus regardées et vos vidéos revues dans votre navigateur.",
        },
        {
          question: "Google Takeout peut-il récupérer un historique suspendu ou supprimé ?",
          answer:
            "Non. Ni YouTube Recap ni Playback Stats ne peuvent reconstruire des données que Google n’a jamais enregistrées ou déjà effacées. L’analyse porte sur toutes les entrées valides encore présentes dans l’archive.",
        },
        {
          question: "Est-ce compatible avec iPhone et Android ?",
          answer:
            "Oui. Vous pouvez demander l’export Takeout depuis un navigateur mobile et sélectionner le fichier ZIP, JSON ou HTML directement sur Playback Stats ; les très grosses archives sur plusieurs années restent plus rapides sur ordinateur.",
        },
        {
          question: "L’historique YouTube Music est-il aussi pris en compte ?",
          answer:
            "Google Takeout exporte YouTube et YouTube Music dans le même ensemble. Vous pouvez activer l’option permettant d’exclure YouTube Music dans le tableau de bord pour ne voir que vos vidéos.",
        },
        {
          question: "Playback Stats téléverse-t-il mon historique YouTube ?",
          answer:
            "Non. La lecture du fichier et la génération des graphiques s’effectuent entièrement dans votre onglet de navigateur, sans point d’envoi serveur.",
        },
      ],
    },
    relatedSection: {
      badge: "Analyse 100 % locale dans votre navigateur",
      title: "Consultez dès maintenant vos chaînes favorites et vidéos revues",
      description:
        "Vous avez déjà votre archive Takeout ZIP ou watch-history.json ? Ouvrez-la localement pour créer votre tableau de bord 2026 et votre carte ADN partageable.",
      primaryCta: "Analyser mon historique 2026",
      channelsGuideCta: "Guide des chaînes les plus regardées",
      homeCta: "Retour à l’accueil en français",
      spotifyCta: "Analyser mon historique Spotify",
    },
  },
}

export function buildLocalizedGuideMetadata(
  locale: LocalizedGuideLocale,
  slug: LocalizedGuideSlug,
): Metadata {
  const canonicalUrl = `${baseUrl}/${locale}/guides/${slug}`
  const languages = getGuideLanguageAlternates(slug)
  const alternateLocale = (["en", ...localizedGuideLocales] as Locale[])
    .filter((candidate) => candidate !== locale)
    .map((candidate) => guideOgLocales[candidate])

  const meta =
    slug === "how-to-see-most-watched-youtube-channels"
      ? mostWatchedChannelsGuides[locale].meta
      : recapNotShowingGuides[locale].meta

  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      siteName: "Playback Stats",
      locale: guideOgLocales[locale],
      alternateLocale,
      title: meta.title,
      description: meta.ogDescription,
      images: [{ url: "/og-youtube.jpg", width: 1200, height: 630, alt: meta.ogImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.twitterDescription,
      images: ["/og-youtube.jpg"],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}
