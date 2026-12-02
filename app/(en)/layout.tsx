import "@/app/globals.css"
import RootDocument, { ROOT_METADATA } from "@/components/root-document"

export const metadata = ROOT_METADATA

export default function EnRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <RootDocument locale="en">{children}</RootDocument>
}
