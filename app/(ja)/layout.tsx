import "@/app/globals.css"
import RootDocument, { ROOT_METADATA } from "@/components/root-document"

export const metadata = ROOT_METADATA

export default function JapaneseRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <RootDocument locale="ja">{children}</RootDocument>
}
