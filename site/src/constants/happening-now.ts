import dayjs from 'dayjs'
import bogoReliefTeam from '../assets/landing_page/photos/bogo-relief-team.jpg'
import caresMembers from '../assets/landing_page/photos/cares-members.jpg'
import type { PublicEvent } from '../types/happening-now'

/** The page banner, styled like the home page's Achievements banner (LandingPageHeader). */
export const HAPPENING_NOW_HEADER = {
  title: 'Happening',
  accent: 'Now',
  description:
    'Every CARES outreach running across Mandaue and Lapu-Lapu, and the ones coming up next.',
  photos: {
    left: caresMembers,
    right: bogoReliefTeam,
    leftPosition: '50% 30%',
  },
  waveFill: 'sage',
  // The user asked for no lime line under this banner's title (the home banners keep theirs).
  divider: false,
} as const

/** Banner text after today's date when nothing is running or still to start today. */
export const HAPPENING_NOW_QUIET_DESCRIPTION = 'No outreach is running today.'

/** The CARES Android app. Pinned to the release the user gave; update it with each new APK. */
export const CARES_APP_VERSION = '1.0.19'
export const CARES_APP_DOWNLOAD_URL =
  'https://github.com/ford-HUB/cares-infra/releases/download/v1.0.19/cares-1.0.19.apk'

/** `8:00 AM – 12:00 PM`. */
export function formatEventTime(event: PublicEvent): string {
  return `${dayjs(event.startsAt).format('h:mm A')} – ${dayjs(event.endsAt).format('h:mm A')}`
}

/** `Open slots: 16` or `Open to all`. */
export function formatEventSlots(event: PublicEvent): string {
  if (event.slots === null) return 'Open to all'
  const open = Math.max(event.slots - event.volunteers, 0)
  return open === 0 ? 'Full' : `${open} slot${open === 1 ? '' : 's'} open`
}
