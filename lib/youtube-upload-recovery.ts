import type { Locale } from "./i18n.ts"
import type {
  ImportErrorGuidance,
  YoutubeImportErrorCode,
  YoutubeImportErrorReason,
} from "./youtube-import.ts"

export type DiagnosticUploadReason =
  | "spotify_export_in_youtube"
  | "tiktok_export_in_youtube"
  | "apple_music_export_in_youtube"
  | "youtube_search_only"
  | "youtube_other_data_only"
  | "multi_part_or_other_google_takeout"
  | "saved_webpage_html"

export interface UploadRecoveryActionLabels {
  chooseAnother: string
  openSpotify: string
  openTikTok: string
  openAppleMusic: string
  openTakeout: string
  trySample: string
}

export interface ResolvedUploadRecovery {
  guidance: ImportErrorGuidance
  labels: UploadRecoveryActionLabels
  showChooseAnother: boolean
  showSpotifyLink: boolean
  showTikTokLink: boolean
  showAppleMusicLink: boolean
  showTakeoutLink: boolean
  showSampleLink: boolean
  tone: "emerald" | "red"
}

const ACTION_LABELS: Record<Locale, UploadRecoveryActionLabels> = {
  en: {
    chooseAnother: "Choose another file",
    openSpotify: "Open Spotify Analyzer",
    openTikTok: "Open TikTok Analyzer",
    openAppleMusic: "Open Apple Music Analyzer",
    openTakeout: "Open Google Takeout",
    trySample: "Try sample recap",
  },
  de: {
    chooseAnother: "Andere Datei wählen",
    openSpotify: "Spotify-Analyse öffnen",
    openTikTok: "TikTok-Analyse öffnen",
    openAppleMusic: "Apple-Music-Analyse öffnen",
    openTakeout: "Google Takeout öffnen",
    trySample: "Beispiel-Rückblick testen",
  },
  fr: {
    chooseAnother: "Choisir un autre fichier",
    openSpotify: "Ouvrir l’analyse Spotify",
    openTikTok: "Ouvrir l’analyse TikTok",
    openAppleMusic: "Ouvrir l’analyse Apple Music",
    openTakeout: "Ouvrir Google Takeout",
    trySample: "Essayer l’exemple",
  },
  es: {
    chooseAnother: "Elegir otro archivo",
    openSpotify: "Abrir analizador de Spotify",
    openTikTok: "Abrir analizador de TikTok",
    openAppleMusic: "Abrir analizador de Apple Music",
    openTakeout: "Abrir Google Takeout",
    trySample: "Probar resumen de ejemplo",
  },
  ja: {
    chooseAnother: "別のファイルを選択",
    openSpotify: "Spotify 分析を開く",
    openTikTok: "TikTok 分析を開く",
    openAppleMusic: "Apple Music 分析を開く",
    openTakeout: "Google Takeout を開く",
    trySample: "サンプル集計を試す",
  },
}

const REASON_GUIDANCE: Record<Locale, Record<DiagnosticUploadReason, ImportErrorGuidance>> = {
  en: {
    spotify_export_in_youtube: {
      title: "This looks like a Spotify export",
      message: "We spotted Spotify streaming history files instead of YouTube Takeout data.",
      action: "Open our Spotify Analyzer to process this exact file privately in your browser.",
    },
    tiktok_export_in_youtube: {
      title: "This looks like a TikTok data export",
      message: "We spotted TikTok watch history files instead of YouTube Google Takeout data.",
      action: "Open our TikTok Wrapped Analyzer to process this exact export privately in your browser.",
    },
    apple_music_export_in_youtube: {
      title: "This looks like an Apple Music export",
      message: "We spotted Apple Media Services files instead of YouTube Google Takeout data.",
      action: "Open our Apple Music Analyzer to process this exact ZIP privately in your browser.",
    },
    youtube_search_only: {
      title: "This is YouTube search history, not watch history",
      message: "Playback Stats needs your watched videos, not your search queries.",
      action: "Look inside the same YouTube history folder for watch-history.html or watch-history.json, or select the full Takeout ZIP.",
    },
    youtube_other_data_only: {
      title: "Your YouTube ZIP did not include watch history",
      message: "We found other YouTube files (like subscriptions, playlists, or videos), but no watch-history file inside.",
      action: "In Google Takeout, confirm you are on the right Google account, check that YouTube Watch History is enabled, and keep 'history' checked under YouTube data.",
    },
    multi_part_or_other_google_takeout: {
      title: "YouTube watch history is not in this Takeout part",
      message: "Large Google Takeout exports are split across multiple ZIPs (-001, -002…) or contain other Google services like Drive or Photos.",
      action: "Try another ZIP part from the same export, or click 'Deselect all' in Google Takeout and export only YouTube for a fast small ZIP.",
    },
    saved_webpage_html: {
      title: "Saved webpages do not contain Takeout watch history",
      message: "This looks like a browser-saved page or Takeout's archive_browser.html index rather than watch-history.html.",
      action: "Export from Google Takeout and upload the original ZIP or the watch-history.html / watch-history.json file inside it.",
    },
  },
  de: {
    spotify_export_in_youtube: {
      title: "Das sieht nach einem Spotify-Export aus",
      message: "Wir haben Spotify-Streaming-Dateien statt Google-Takeout-Daten für YouTube erkannt.",
      action: "Öffne unsere Spotify-Analyse, um genau diese Datei lokal im Browser auszuwerten.",
    },
    tiktok_export_in_youtube: {
      title: "Das sieht nach einem TikTok-Datenexport aus",
      message: "Wir haben TikTok-Verlaufsdateien statt Google-Takeout-Daten für YouTube erkannt.",
      action: "Öffne unsere TikTok-Analyse, um genau diesen Export lokal im Browser auszuwerten.",
    },
    apple_music_export_in_youtube: {
      title: "Das sieht nach einem Apple-Music-Export aus",
      message: "Wir haben Apple-Media-Services-Dateien statt Google-Takeout-Daten für YouTube erkannt.",
      action: "Öffne unsere Apple-Music-Analyse, um genau dieses ZIP lokal im Browser auszuwerten.",
    },
    youtube_search_only: {
      title: "Das ist dein YouTube-Suchverlauf, nicht der Wiedergabeverlauf",
      message: "Playback Stats benötigt deine angesehenen Videos statt deiner Suchanfragen.",
      action: "Wähle im selben Verlaufsordner Wiedergabeverlauf.html / watch-history.json oder das komplette Takeout-ZIP.",
    },
    youtube_other_data_only: {
      title: "Dieses YouTube-ZIP enthält keinen Wiedergabeverlauf",
      message: "Es wurden andere YouTube-Daten (z. B. Abos, Playlists oder Videos) gefunden, aber keine Verlaufsdatei.",
      action: "Prüfe in Google Takeout das richtige Google-Konto, ob der Wiedergabeverlauf aktiv ist, und lasse „Verlauf“ bei YouTube aktiviert.",
    },
    multi_part_or_other_google_takeout: {
      title: "In diesem Takeout-Teil fehlt der YouTube-Verlauf",
      message: "Große Takeout-Exporte werden in mehrere ZIP-Dateien (-001, -002…) geteilt oder enthalten andere Google-Dienste.",
      action: "Teste einen anderen ZIP-Teil oder klicke in Google Takeout auf „Auswahl aufheben“ und exportiere nur YouTube.",
    },
    saved_webpage_html: {
      title: "Gespeicherte Webseiten enthalten keinen Takeout-Verlauf",
      message: "Diese Datei wirkt wie eine im Browser gespeicherte Seite oder archive_browser.html statt watch-history.html.",
      action: "Exportiere deine Daten über Google Takeout und lade das ZIP oder die Datei watch-history.html / .json hoch.",
    },
  },
  fr: {
    spotify_export_in_youtube: {
      title: "Ce fichier ressemble à un export Spotify",
      message: "Nous avons détecté un historique d’écoute Spotify plutôt qu’un export YouTube Google Takeout.",
      action: "Ouvrez notre analyse Spotify pour traiter ce fichier localement dans votre navigateur.",
    },
    tiktok_export_in_youtube: {
      title: "Ce fichier ressemble à un export TikTok",
      message: "Nous avons détecté un historique de visionnage TikTok plutôt qu’un export YouTube Google Takeout.",
      action: "Ouvrez notre analyse TikTok pour traiter ce fichier localement dans votre navigateur.",
    },
    apple_music_export_in_youtube: {
      title: "Ce fichier ressemble à un export Apple Music",
      message: "Nous avons détecté une archive Apple Media Services plutôt qu’un export YouTube Google Takeout.",
      action: "Ouvrez notre analyse Apple Music pour traiter ce ZIP localement dans votre navigateur.",
    },
    youtube_search_only: {
      title: "C’est votre historique de recherche, pas de visionnage",
      message: "Playback Stats a besoin des vidéos regardées plutôt que de vos recherches YouTube.",
      action: "Sélectionnez historique-des-vidéos-regardées.html / watch-history.json dans le même dossier, ou l’archive ZIP complète.",
    },
    youtube_other_data_only: {
      title: "Cette archive YouTube ne contient pas l’historique de visionnage",
      message: "Nous avons trouvé d’autres données YouTube (abonnements, playlists ou vidéos), mais aucun fichier d’historique.",
      action: "Dans Google Takeout, vérifiez le bon compte Google, que l’historique YouTube est activé et que « historique » est coché.",
    },
    multi_part_or_other_google_takeout: {
      title: "L’historique YouTube n’est pas dans cette partie Takeout",
      message: "Les gros exports Takeout sont découpés en plusieurs ZIP (-001, -002…) ou contiennent d’autres services Google.",
      action: "Essayez un autre ZIP du même export, ou cliquez sur « Tout désélectionner » dans Takeout pour n’exporter que YouTube.",
    },
    saved_webpage_html: {
      title: "Une page web enregistrée ne contient pas l’historique Takeout",
      message: "Ce fichier ressemble à une page enregistrée depuis le navigateur ou à archive_browser.html plutôt qu’à l’historique.",
      action: "Exportez depuis Google Takeout puis importez le ZIP original ou le fichier watch-history.html / .json.",
    },
  },
  es: {
    spotify_export_in_youtube: {
      title: "Este archivo parece una exportación de Spotify",
      message: "Detectamos archivos de historial de Spotify en lugar de datos de YouTube de Google Takeout.",
      action: "Abre el analizador de Spotify para procesar este mismo archivo de forma privada en tu navegador.",
    },
    tiktok_export_in_youtube: {
      title: "Este archivo parece una exportación de TikTok",
      message: "Detectamos archivos de historial de TikTok en lugar de datos de YouTube de Google Takeout.",
      action: "Abre el analizador de TikTok para procesar este mismo archivo de forma privada en tu navegador.",
    },
    apple_music_export_in_youtube: {
      title: "Este archivo parece una exportación de Apple Music",
      message: "Detectamos archivos de Apple Media Services en lugar de datos de YouTube de Google Takeout.",
      action: "Abre el analizador de Apple Music para procesar este mismo ZIP de forma privada en tu navegador.",
    },
    youtube_search_only: {
      title: "Este es tu historial de búsquedas, no de reproducciones",
      message: "Playback Stats necesita los videos que viste, no tus búsquedas de YouTube.",
      action: "Busca historial-de-reproducciones.html o watch-history.json en la misma carpeta, o sube el ZIP completo.",
    },
    youtube_other_data_only: {
      title: "Este ZIP de YouTube no incluye el historial de reproducciones",
      message: "Encontramos otros datos de YouTube (suscripciones, listas o videos), pero falta el archivo de historial.",
      action: "En Google Takeout verifica que usaste la cuenta correcta, que el historial estaba activo y que «historial» está marcado.",
    },
    multi_part_or_other_google_takeout: {
      title: "El historial de YouTube no está en esta parte de Takeout",
      message: "Las exportaciones grandes se dividen en varios ZIP (-001, -002…) o incluyen otros servicios como Drive o Fotos.",
      action: "Prueba otro ZIP de la misma exportación, o pulsa «Desmarcar todo» en Google Takeout y exporta solo YouTube.",
    },
    saved_webpage_html: {
      title: "Las páginas guardadas no incluyen el historial de Takeout",
      message: "Este archivo parece una página guardada del navegador o archive_browser.html en lugar de watch-history.html.",
      action: "Exporta desde Google Takeout y sube el ZIP original o el archivo watch-history.html / watch-history.json.",
    },
  },
  ja: {
    spotify_export_in_youtube: {
      title: "Spotify のエクスポートファイルのようです",
      message: "YouTube の Google Takeout ではなく、Spotify の再生履歴ファイルが検出されました。",
      action: "Spotify 分析ページを開くと、このファイルをそのままブラウザ内でローカル集計できます。",
    },
    tiktok_export_in_youtube: {
      title: "TikTok のエクスポートファイルのようです",
      message: "YouTube の Google Takeout ではなく、TikTok の視聴履歴ファイルが検出されました。",
      action: "TikTok 分析ページを開くと、このファイルをそのままブラウザ内でローカル集計できます。",
    },
    apple_music_export_in_youtube: {
      title: "Apple Music のエクスポートファイルのようです",
      message: "YouTube の Google Takeout ではなく、Apple Media Services のファイルが検出されました。",
      action: "Apple Music 分析ページを開くと、この ZIP をそのままブラウザ内でローカル集計できます。",
    },
    youtube_search_only: {
      title: "再生履歴ではなく検索履歴ファイルです",
      message: "Playback Stats で集計するには、検索履歴ではなく視聴・再生履歴が必要です。",
      action: "同じ履歴フォルダ内の 再生履歴.html / watch-history.json、または元の Takeout ZIP を選択してください。",
    },
    youtube_other_data_only: {
      title: "この YouTube ZIP に再生履歴が含まれていません",
      message: "登録チャンネルや再生リストなど他の YouTube データは見つかりましたが、再生履歴ファイルがありません。",
      action: "Google Takeout で正しいアカウントか、YouTube の再生履歴がオンか、「履歴」にチェックが入っているか確認してください。",
    },
    multi_part_or_other_google_takeout: {
      title: "この Takeout 分割ファイルには YouTube 履歴がありません",
      message: "大きな Takeout は複数の ZIP（-001, -002…）に分割されるか、Drive・フォトなど他のサービスのみを含みます。",
      action: "同じエクスポートの別の ZIP を試すか、Takeout で「すべて選択解除」して YouTube のみ再エクスポートしてください。",
    },
    saved_webpage_html: {
      title: "保存したウェブページからは集計できません",
      message: "watch-history.html ではなく、ブラウザで保存したページや archive_browser.html のようです。",
      action: "Google Takeout から出力した元の ZIP、または中の 再生履歴.html / watch-history.json を選択してください。",
    },
  },
}

const SMALL_TAKEOUT_ZIP_BYTES = 1024 * 1024
const LARGE_TAKEOUT_ZIP_BYTES = 100 * 1024 * 1024

type SizeSpecificUploadReason = "small_takeout_zip" | "large_youtube_other_data_zip"

const SIZE_SPECIFIC_GUIDANCE: Record<Locale, Record<SizeSpecificUploadReason, ImportErrorGuidance>> = {
  en: {
    small_takeout_zip: {
      title: "This ZIP is under 1 MB — it is likely the wrong Takeout part",
      message: "Sub-1 MB Takeout ZIPs usually hold only the archive_browser.html index or an empty split part (-001) instead of YouTube watch history.",
      action: "Look for a larger ZIP part (typically several MB+) from the same Google Takeout export, or click 'Deselect all' in Takeout and export only YouTube with 'history' checked.",
    },
    large_youtube_other_data_zip: {
      title: "This 100 MB+ YouTube ZIP contains media/other data, not watch history",
      message: "Large YouTube exports are usually filled with uploaded videos, Shorts, or playlists, while watch history sits in a separate smaller ZIP part (-002, -003…) or was unchecked.",
      action: "First try the smaller sibling ZIP from the same export. If you only got one ZIP, reopen Google Takeout → YouTube and YouTube Music → 'All YouTube data included' and keep only 'history' checked for a tiny fast ZIP.",
    },
  },
  de: {
    small_takeout_zip: {
      title: "Dieses ZIP ist kleiner als 1 MB – vermutlich der falsche Takeout-Teil",
      message: "Takeout-ZIPs unter 1 MB enthalten meist nur archive_browser.html oder einen leeren Teil (-001) statt des YouTube-Wiedergabeverlaufs.",
      action: "Prüfe einen größeren ZIP-Teil (oft mehrere MB+) aus demselben Export oder klicke in Google Takeout auf „Auswahl aufheben“ und exportiere nur YouTube mit aktiviertem „Verlauf“.",
    },
    large_youtube_other_data_zip: {
      title: "Dieses 100-MB+-YouTube-ZIP enthält andere Daten, keinen Wiedergabeverlauf",
      message: "Sehr große YouTube-ZIPs bestehen meist aus hochgeladenen Videos, Shorts oder Playlists – der Verlauf liegt oft in einem kleineren Teil-ZIP (-002, -003…) oder war abgewählt.",
      action: "Teste zuerst das kleinere ZIP aus demselben Export. Sonst wähle in Google Takeout unter „YouTube und YouTube Music“ → „Alle YouTube-Daten enthalten“ nur „Verlauf“ für ein kleines, schnelles ZIP.",
    },
  },
  fr: {
    small_takeout_zip: {
      title: "Ce ZIP fait moins de 1 Mo — c’est probablement la mauvaise partie Takeout",
      message: "Les archives Takeout de moins de 1 Mo contiennent souvent uniquement archive_browser.html ou une partie vide (-001), sans l’historique YouTube.",
      action: "Essayez une partie ZIP plus volumineuse (souvent plusieurs Mo+) du même export, ou cliquez sur « Tout désélectionner » dans Takeout pour n’exporter que YouTube avec « historique » coché.",
    },
    large_youtube_other_data_zip: {
      title: "Ce ZIP YouTube de plus de 100 Mo ne contient pas l’historique de visionnage",
      message: "Les archives YouTube très lourdes contiennent généralement vos vidéos, Shorts ou playlists ; l’historique se trouve dans une autre partie ZIP plus petite (-002, -003…) ou n’était pas coché.",
      action: "Testez d’abord le ZIP plus petit du même export. Sinon, dans Google Takeout → YouTube et YouTube Music → « Toutes les données YouTube incluses », ne cochez que « historique » pour obtenir un petit ZIP rapide.",
    },
  },
  es: {
    small_takeout_zip: {
      title: "Este ZIP pesa menos de 1 MB: suele ser la parte incorrecta de Takeout",
      message: "Los ZIP de Takeout menores de 1 MB normalmente solo incluyen archive_browser.html o una parte dividida vacía (-001), sin tu historial de YouTube.",
      action: "Busca otra parte ZIP más grande (varios MB+) de la misma exportación, o pulsa «Anular toda la selección» en Google Takeout y exporta solo YouTube con «historial» marcado.",
    },
    large_youtube_other_data_zip: {
      title: "Este ZIP de YouTube (>100 MB) contiene otros datos, no tu historial",
      message: "Los ZIP de YouTube tan grandes suelen llevar videos subidos, Shorts o listas, mientras que el historial quedó en otra parte ZIP más pequeña (-002, -003…) o desmarcado.",
      action: "Prueba primero el ZIP más pequeño de la misma exportación. Si solo recibiste uno, abre Google Takeout → YouTube y YouTube Music → «Se incluyen todos los datos de YouTube» y deja marcado solo «historial».",
    },
  },
  ja: {
    small_takeout_zip: {
      title: "1 MB 未満の ZIP のため、別の分割ファイルの可能性が高いです",
      message: "1 MB 未満の Takeout ZIP には archive_browser.html や別サービスのデータだけが入っており、YouTube の再生履歴が含まれていないことがよくあります。",
      action: "同じエクスポート内のより大きい ZIP（数 MB 以上）を選択するか、Google Takeout で「選択をすべて解除」し、「YouTube と YouTube Music」の「履歴」だけを再エクスポートしてください。",
    },
    large_youtube_other_data_zip: {
      title: "100 MB 超の YouTube ZIP ですが、再生履歴が含まれていません",
      message: "容量が大きい ZIP はアップロード動画やショート・再生リストなどが中心で、再生履歴は別の小さい分割 ZIP（-002 / -003…）に入っているか、選択から外れています。",
      action: "まず同じエクスポートの小さい ZIP を試してください。1 つだけの場合は、Google Takeout で「YouTube と YouTube Music」→「すべての YouTube データが含まれます」から「履歴」だけを残すと小さく高速に出力できます。",
    },
  },
}

const DIAGNOSTIC_REASONS = new Set<string>([
  "spotify_export_in_youtube",
  "tiktok_export_in_youtube",
  "apple_music_export_in_youtube",
  "youtube_search_only",
  "youtube_other_data_only",
  "multi_part_or_other_google_takeout",
  "saved_webpage_html",
])

function resolveSizeSpecificGuidance(
  locale: Locale,
  reason: YoutubeImportErrorReason,
  fileSizeBytes?: number,
): ImportErrorGuidance | null {
  if (typeof fileSizeBytes !== "number" || fileSizeBytes <= 0) return null
  const localized = SIZE_SPECIFIC_GUIDANCE[locale] ?? SIZE_SPECIFIC_GUIDANCE.en
  if (reason === "multi_part_or_other_google_takeout" && fileSizeBytes < SMALL_TAKEOUT_ZIP_BYTES) {
    return localized.small_takeout_zip
  }
  if (reason === "youtube_other_data_only" && fileSizeBytes > LARGE_TAKEOUT_ZIP_BYTES) {
    return localized.large_youtube_other_data_zip
  }
  return null
}

export function resolveYoutubeUploadRecovery(
  locale: Locale,
  code: YoutubeImportErrorCode,
  reason: YoutubeImportErrorReason,
  fallbackGuidance: ImportErrorGuidance,
  fileSizeBytes?: number,
): ResolvedUploadRecovery {
  const labels = ACTION_LABELS[locale] ?? ACTION_LABELS.en
  const diagnosticCopy =
    resolveSizeSpecificGuidance(locale, reason, fileSizeBytes) ??
    (DIAGNOSTIC_REASONS.has(reason)
      ? (REASON_GUIDANCE[locale] ?? REASON_GUIDANCE.en)[reason as DiagnosticUploadReason]
      : null)
  const guidance = diagnosticCopy ?? fallbackGuidance

  if (
    reason === "spotify_export_in_youtube" ||
    reason === "tiktok_export_in_youtube" ||
    reason === "apple_music_export_in_youtube"
  ) {
    return {
      guidance,
      labels,
      showChooseAnother: true,
      showSpotifyLink: reason === "spotify_export_in_youtube",
      showTikTokLink: reason === "tiktok_export_in_youtube",
      showAppleMusicLink: reason === "apple_music_export_in_youtube",
      showTakeoutLink: false,
      showSampleLink: false,
      tone: "emerald",
    }
  }

  const showTakeoutLink =
    reason === "youtube_other_data_only" ||
    reason === "multi_part_or_other_google_takeout" ||
    reason === "saved_webpage_html" ||
    code === "html_format" ||
    code === "empty_history" ||
    (code === "incorrect_takeout_path" && reason !== "youtube_search_only" && reason !== "folder_drop")

  return {
    guidance,
    labels,
    showChooseAnother: true,
    showSpotifyLink: false,
    showTikTokLink: false,
    showAppleMusicLink: false,
    showTakeoutLink,
    showSampleLink: true,
    tone: "red",
  }
}
