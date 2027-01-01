let currentScrollId = 0

function scrollIntoViewAsync(
  element: HTMLElement,
  options: ScrollIntoViewOptions,
): Promise<void> {
  const result = element.scrollIntoView(options) as unknown

  if (result instanceof Promise) {
    return result.then(() => undefined)
  }

  return new Promise((resolve) => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const finish = () => {
      if (timeoutId !== undefined) clearTimeout(timeoutId)
      window.removeEventListener("scrollend", finish)
      window.removeEventListener("scroll", onScroll)
      resolve()
    }

    const onScroll = () => {
      if (timeoutId !== undefined) clearTimeout(timeoutId)
      timeoutId = setTimeout(finish, 120)
    }

    window.addEventListener("scrollend", finish, { once: true })
    window.addEventListener("scroll", onScroll, { passive: true })
    timeoutId = setTimeout(finish, 120)
  })
}

/**
 * Smoothly scrolls to a target element by ID and optionally focuses a descendant
 * control after scrolling completes without triggering a competing scroll jump.
 */
export async function scrollToTargetAndFocus(
  targetId: string,
  focusSelector?: string,
): Promise<void> {
  if (typeof document === "undefined" || typeof window === "undefined") return
  const target = document.getElementById(targetId)
  if (!target) return

  const scrollId = ++currentScrollId
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

  await scrollIntoViewAsync(target, {
    behavior: prefersReducedMotion ? "auto" : "smooth",
    block: "start",
  })

  if (scrollId !== currentScrollId || !focusSelector) return

  const focusable = target.querySelector<HTMLElement>(focusSelector)
  focusable?.focus({ preventScroll: true })
}
