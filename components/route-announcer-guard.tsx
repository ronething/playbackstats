"use client"

import { useEffect } from "react"

const ROUTE_ANNOUNCER_TAG = "next-route-announcer"

function markNoTranslate(node: Element | null | undefined): void {
  if (!node) return
  if (node.getAttribute("translate") !== "no") {
    node.setAttribute("translate", "no")
  }
  node.classList.add("notranslate")
}

export function guardRouteAnnouncer(root: Document = document): boolean {
  const announcers = root.getElementsByTagName(ROUTE_ANNOUNCER_TAG)
  if (announcers.length === 0) return false
  for (let i = 0; i < announcers.length; i += 1) {
    const announcer = announcers[i]
    markNoTranslate(announcer)
    const shadowChildren = announcer.shadowRoot?.children
    if (shadowChildren) {
      for (let j = 0; j < shadowChildren.length; j += 1) {
        markNoTranslate(shadowChildren[j])
      }
    }
  }
  return true
}

/**
 * Prevents browser auto-translate (e.g. Chrome Mobile Translate) from wrapping
 * the bare text node inside Next.js's <next-route-announcer> open Shadow DOM
 * portal with <font> tags, which causes React NotFoundError: removeChild
 * crashes on subsequent client-side route transitions (such as / -> /dashboard).
 */
export default function RouteAnnouncerGuard() {
  useEffect(() => {
    guardRouteAnnouncer(document)
    if (typeof MutationObserver === "undefined" || !document.body) return

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node instanceof Element && node.localName === ROUTE_ANNOUNCER_TAG) {
            guardRouteAnnouncer(document)
            return
          }
        }
      }
    })

    observer.observe(document.body, { childList: true })
    return () => observer.disconnect()
  }, [])

  return null
}
