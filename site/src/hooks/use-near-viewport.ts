import { useEffect, useRef, useState } from 'react'

/**
 * True once the element comes within `rootMargin` of the viewport, and stays
 * true. For work a section only needs when someone scrolls to it.
 */
export function useNearViewport<T extends Element>(rootMargin = '100% 0px') {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const node = ref.current
    if (!node || near) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [rootMargin, near])

  return { ref, near }
}
