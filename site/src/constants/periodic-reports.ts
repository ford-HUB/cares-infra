import type { PeriodicReportTab } from '../types/periodic-report'
import { ADMIN_PERIODIC_REPORTS_PATH } from './routes'

export const PERIODIC_REPORTS_LABEL = 'Periodic Reports'

/** The open tab lives in the URL, so reload, Back and shared links keep it. */
export const PERIODIC_REPORT_TAB_PARAM = 'tab'

export const PERIODIC_REPORT_TABS: PeriodicReportTab[] = ['monthly', 'annual']

export const PERIODIC_REPORT_TAB_LABELS: Record<PeriodicReportTab, string> = {
  monthly: 'Monthly',
  annual: 'Annual',
}

export const DEFAULT_PERIODIC_REPORT_TAB: PeriodicReportTab = 'monthly'

export function periodicReportsPath(tab: PeriodicReportTab): string {
  return `${ADMIN_PERIODIC_REPORTS_PATH}?${PERIODIC_REPORT_TAB_PARAM}=${tab}`
}

/** Anything unknown or missing opens the default tab. */
export function periodicReportTabOf(value: string | null): PeriodicReportTab {
  return PERIODIC_REPORT_TABS.find((tab) => tab === value) ?? DEFAULT_PERIODIC_REPORT_TAB
}

export function periodicReportTabId(tab: PeriodicReportTab): string {
  return `periodic-reports-tab-${tab}`
}

export const PERIODIC_REPORTS_PANEL_ID = 'periodic-reports-panel'
