import { notFound } from "next/navigation"

import "@/app/globals.css"
import RootDocument, { ROOT_METADATA, ROOT_VIEWPORT } from "@/components/root-document"
import { isLocale, locales } from "@/lib/i18n"

export const metadata = ROOT_METADATA
export const viewport = ROOT_VIEWPORT
export const dynamicParams = false

export function generateStaticParams() {
  return locales.filter((locale) => locale !== "en").map((locale) => ({ locale }))
}

export default async function LocalizedRootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  const { locale } = await params
  if (!isLocale(locale) || locale === "en") notFound()

  return <RootDocument locale={locale}>{children}</RootDocument>
}
