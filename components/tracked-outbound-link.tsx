"use client"

import type React from "react"

import { trackEvent, type AnalyticsProperties } from "@/lib/analytics"

interface TrackedOutboundLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  eventName: string
  eventProps?: AnalyticsProperties
}

export default function TrackedOutboundLink({
  eventName,
  eventProps,
  onClick,
  ...props
}: TrackedOutboundLinkProps) {
  return (
    <a
      {...props}
      onClick={(event) => {
        trackEvent(eventName, eventProps)
        onClick?.(event)
      }}
    />
  )
}
