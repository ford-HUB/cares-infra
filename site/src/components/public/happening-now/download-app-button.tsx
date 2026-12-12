import { Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CARES_APP_DOWNLOAD_URL, CARES_APP_VERSION } from '../../../constants/happening-now'

interface DownloadAppButtonProps {
  /** `light` on the dark green bands, `dark` on light ground. */
  tone?: 'light' | 'dark'
  className?: string
}

/** Downloads the CARES Android APK straight from the GitHub release. */
export function DownloadAppButton({ tone = 'light', className }: DownloadAppButtonProps) {
  return (
    <div className={cn('flex flex-col items-start gap-1.5', className)}>
      <a
        href={CARES_APP_DOWNLOAD_URL}
        rel="noopener"
        className={cn(
          'inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold shadow-sm transition-[transform,background-color] duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:hover:translate-y-0',
          tone === 'light'
            ? 'bg-[#f3e5bf] text-[var(--cares-about-poster)] hover:bg-[#f7edd2] focus-visible:ring-[#f3e5bf] focus-visible:ring-offset-[var(--cares-about-poster)]'
            : 'bg-[var(--cares-primary)] text-white hover:bg-[var(--cares-primary-hover)] focus-visible:ring-[var(--cares-primary)]',
        )}
      >
        <Download aria-hidden className="h-4.5 w-4.5" />
        Download now
      </a>
      <span
        className={cn(
          'text-[12px]',
          tone === 'light' ? 'text-white/65' : 'text-[var(--cares-muted)]',
        )}
      >
        CARES app for Android · v{CARES_APP_VERSION}
      </span>
    </div>
  )
}
