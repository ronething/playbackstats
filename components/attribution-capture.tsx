"use client"

import { useEffect } from "react"

import { trackEvent } from "@/lib/analytics"
import { captureBrowserOrderAttribution } from "@/lib/attribution"
import {
  cleanCheckoutCallbackUrl,
  clearReturnedCheckoutCallback,
  getPendingCheckout,
  getStoredPlusToken,
  inferRecapPlusPlatform,
  isCheckoutVerificationInFlight,
  readReturnedCheckoutCallback,
  verifyRecapPlusCheckout,
} from "@/lib/recap-plus-client"

export default function AttributionCapture() {
  useEffect(() => {
    captureBrowserOrderAttribution()

    const hasCheckoutReturnSignal =
      window.location.search.includes("checkout=success") ||
      readReturnedCheckoutCallback()?.state === "success"

    if (!hasCheckoutReturnSignal || getStoredPlusToken()) {
      return
    }

    // Fallback unlock verification for pages where RecapPlusModal is not mounted
    // (e.g. empty dashboard state or sample-mode returns without an IndexedDB dataset).
    const timer = window.setTimeout(() => {
      if (getStoredPlusToken() || isCheckoutVerificationInFlight()) return
      const returned = cleanCheckoutCallbackUrl()
      const pending = getPendingCheckout()
      if (returned?.state !== "success") return

      const sessionId = pending?.sessionId
      const orderNo = returned.orderNo ?? pending?.orderNo
      if (!sessionId && !orderNo) return

      void verifyRecapPlusCheckout({ sessionId, orderNo })
        .then((result) => {
          if (result.unlocked) {
            clearReturnedCheckoutCallback()
            const platform =
              result.platform ?? pending?.platform ?? inferRecapPlusPlatform(result.orderNo ?? orderNo)
            trackEvent("recap_plus_unlocked", { platform, is_sample: false })
          }
        })
        .catch(() => {
          // Modal or next user verify attempt will handle transient errors
        })
    }, 1200)

    return () => window.clearTimeout(timer)
  }, [])

  return null
}
