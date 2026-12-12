import { useEffect } from 'react'

const VISITOR_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown'] as const

/** How long after load late content may still push the target down. */
const HOLD_MS = 6000

/**
 * A link straight to a section (`/#happening-now`, or a redirect like
 * /happening-now) jumps before the page has settled: the font swap shortens
 * it, and photos and fetched content above the section grow it, so the jump
 * lands off target. Re-aim at the section whenever the page resizes for a few
 * seconds after load, until the visitor scrolls themselves.
 */
export function useRealignHashAfterFonts() {
  useEffect(() => {
    const sectionId = decodeURIComponent(window.location.hash.slice(1))
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    // Don't override a restored position on reload or Back.
    if (!sectionId || entry?.type !== 'navigate') return

    let cancelled = false
    const realign = () => {
      if (cancelled) return
      const target = document.getElementById(sectionId)
      if (!target) return
      const offset = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
      if (Math.abs(target.getBoundingClientRect().top - offset) > 2) {
        target.scrollIntoView({ behavior: 'instant' })
      }
    }

    const observer = new ResizeObserver(realign)
    observer.observe(document.body)
    void document.fonts.ready.then(realign)

    const cancel = () => {
      cancelled = true
      observer.disconnect()
    }
    const timer = window.setTimeout(cancel, HOLD_MS)
    for (const event of VISITOR_SCROLL_EVENTS) {
      window.addEventListener(event, cancel, { passive: true })
    }

    return () => {
      window.clearTimeout(timer)
      cancel()
      for (const event of VISITOR_SCROLL_EVENTS) window.removeEventListener(event, cancel)
    }
  }, [])
}
