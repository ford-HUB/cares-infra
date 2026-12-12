import { useState } from 'react'
import { cn } from '@/lib/utils'

/** The landing page's glass hover sweep (see landing-director-message), looped while loading. */
const GLASS_SWEEP =
  'bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.3)_50%,transparent_70%)] bg-[length:250%_100%] bg-no-repeat'

interface EventPhotoProps {
  src: string
  /** Size, position and rounding of the frame; the photo fills it. */
  className?: string
  /** Extra classes for the photo itself (e.g. a hover zoom). */
  imgClassName?: string
}

type PhotoState = 'loading' | 'loaded' | 'failed'

/**
 * An event photo that loads behind a dark-green glass panel with a moving
 * sheen, then fades in. Reduced motion gets a still panel and no fade; a
 * photo that fails stays on the panel, without the sweep. Loads lazily.
 */
export function EventPhoto({ src, className, imgClassName }: EventPhotoProps) {
  // Keyed by src, so a new photo starts loading again without a reset effect.
  const [settled, setSettled] = useState<{ src: string; state: Exclude<PhotoState, 'loading'> } | null>(
    null,
  )
  const state: PhotoState = settled?.src === src ? settled.state : 'loading'

  return (
    <span className={cn('relative block overflow-hidden bg-[var(--cares-about-poster)]', className)}>
      {state !== 'loaded' && (
        <span aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent" />
          <span className="absolute -top-6 left-1/4 h-16 w-1/2 rotate-[-8deg] rounded-full bg-white/10 blur-xl" />
          {state === 'loading' && (
            <span className={cn('absolute inset-0', GLASS_SWEEP, 'motion-safe:animate-landing-glass-loading')} />
          )}
        </span>
      )}
      <img
        src={src}
        alt=""
        // Only visitors who reach the section download it (and spend the image rate limit).
        loading="lazy"
        decoding="async"
        // A photo already in the cache is complete before React sees onLoad.
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0 && settled?.src !== src) {
            setSettled({ src, state: 'loaded' })
          }
        }}
        onLoad={() => setSettled({ src, state: 'loaded' })}
        onError={() => setSettled({ src, state: 'failed' })}
        className={cn(
          'absolute inset-0 h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none',
          state === 'loaded' ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
      />
    </span>
  )
}
