import dayjs from 'dayjs'
import alsFunRun from '../assets/landing_page/photos/als-fun-run.jpg'
import basicEdTutorial from '../assets/landing_page/photos/basic-ed-tutorial.jpg'
import computerLiteracy from '../assets/landing_page/photos/computer-literacy.jpg'
import bogoReliefTeam from '../assets/landing_page/photos/bogo-relief-team.jpg'
import caresMembers from '../assets/landing_page/photos/cares-members.jpg'
import cteCleanUpDrive from '../assets/landing_page/photos/cte-clean-up-drive.jpg'
import loocReads from '../assets/landing_page/photos/looc-reads.jpg'
import mangrovePlanting from '../assets/landing_page/photos/mangrove-planting.jpg'
import waterReliefDistribution from '../assets/landing_page/photos/water-relief-distribution.jpg'
import lnkLeadershipAssembly from '../assets/landing_page/photos/lnk-leadership-assembly.jpg'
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
} as const

/** The CARES Android app. Pinned to the release the user gave; update it with each new APK. */
export const CARES_APP_VERSION = '1.0.19'
export const CARES_APP_DOWNLOAD_URL =
  'https://github.com/ford-HUB/cares-infra/releases/download/v1.0.19/cares-1.0.19.apk'

/**
 * True while the page shows the sample events below instead of a live feed.
 * The page then says so, and search engines are told not to index it.
 */
export const HAPPENING_NOW_USES_SAMPLE_DATA = true

const today = dayjs().startOf('day')
const at = (dayOffset: number, hour: number, minute = 0) =>
  today.add(dayOffset, 'day').hour(hour).minute(minute).toISOString()

/**
 * SAMPLE DATA — not real events. There is no public events feed yet, so the
 * page is laid out with these until one is built. Dates are relative to today
 * so the "ongoing today" section is never empty while the layout is reviewed.
 */
export const SAMPLE_ONGOING_EVENTS: readonly PublicEvent[] = [
  {
    id: 'sample-ongoing-1',
    title: 'Coastal Clean-Up Drive',
    summary: 'Volunteers clear plastic and debris along the shoreline with the barangay.',
    organizer: 'College of Teacher Education',
    venue: 'Barangay Looc, Mandaue City',
    startsAt: at(0, 7),
    endsAt: at(0, 12),
    photo: cteCleanUpDrive,
    volunteers: 64,
    slots: 80,
  },
  {
    id: 'sample-ongoing-2',
    title: 'Computer Literacy Class',
    summary: 'Hands-on basics for senior citizens: email, video calls and staying safe online.',
    organizer: 'College of Computer Studies',
    venue: 'UCLM Computer Laboratory, Mandaue City',
    startsAt: at(0, 9),
    endsAt: at(0, 15),
    photo: computerLiteracy,
    volunteers: 18,
    slots: 20,
  },
  {
    id: 'sample-ongoing-3',
    title: 'Looc READS Reading Session',
    summary: 'One-on-one reading time with Grade 2 and 3 learners.',
    organizer: 'College of Arts and Sciences',
    venue: 'Looc Elementary School, Mandaue City',
    startsAt: at(0, 13),
    endsAt: at(0, 16, 30),
    photo: loocReads,
    volunteers: 22,
    slots: 30,
  },
]

export const SAMPLE_UPCOMING_EVENTS: readonly PublicEvent[] = [
  {
    id: 'sample-upcoming-1',
    title: 'Mangrove Planting',
    summary: 'Plant and tag mangrove propagules with the city environment office.',
    organizer: 'College of Engineering and Architecture',
    venue: 'Mactan coastline, Lapu-Lapu City',
    startsAt: at(3, 6),
    endsAt: at(3, 11),
    photo: mangrovePlanting,
    volunteers: 41,
    slots: 100,
  },
  {
    id: 'sample-upcoming-2',
    title: 'Water Relief Distribution',
    summary: 'Pack and hand out drinking water to families in the affected sitios.',
    organizer: 'College of Business and Accountancy',
    venue: 'Barangay Pajo, Lapu-Lapu City',
    startsAt: at(5, 8),
    endsAt: at(5, 14),
    photo: waterReliefDistribution,
    volunteers: 27,
    slots: 50,
  },
  {
    id: 'sample-upcoming-3',
    title: 'Basic Education Tutorial',
    summary: 'Saturday tutoring in reading and math for elementary learners.',
    organizer: 'College of Teacher Education',
    venue: 'UCLM Campus, Mandaue City',
    startsAt: at(8, 8),
    endsAt: at(8, 12),
    photo: basicEdTutorial,
    volunteers: 12,
    slots: 25,
  },
  {
    id: 'sample-upcoming-4',
    title: 'ALS Fun Run',
    summary: 'Marshal the route and cheer on Alternative Learning System learners.',
    organizer: 'College of Criminal Justice Education',
    venue: 'Mandaue City Sports Complex',
    startsAt: at(12, 5, 30),
    endsAt: at(12, 9),
    photo: alsFunRun,
    volunteers: 56,
    slots: null,
  },
  {
    id: 'sample-upcoming-5',
    title: 'Youth Leadership Assembly',
    summary: 'Facilitate workshops for barangay youth leaders.',
    organizer: 'College of Nursing & Allied Health Sciences',
    venue: 'UCLM Auditorium, Mandaue City',
    startsAt: at(15, 13),
    endsAt: at(15, 17),
    photo: lnkLeadershipAssembly,
    volunteers: 9,
    slots: 40,
  },
]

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
