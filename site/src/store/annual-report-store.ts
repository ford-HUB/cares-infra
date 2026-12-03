import { create } from 'zustand'
import { STATISTICS_DEPARTMENT_ALL } from '../constants/department-statistics'
import { getAnnualReport } from '../services/annual-report-service'
import type { AnnualReport } from '../types/annual-report'

/** Bumped per request; a response for an older year/department is dropped. */
let latestRequest = 0

interface AnnualReportState {
  report: AnnualReport | null
  /** Null until the server answers with the current year. */
  year: number | null
  /** Director only; a coordinator's scope comes from their profile. */
  departmentFilter: string
  loading: boolean
  initialized: boolean
  error: string | null
  fetchReport: () => Promise<void>
  setYear: (year: number) => Promise<void>
  setDepartmentFilter: (department: string) => Promise<void>
  reset: () => void
}

const INITIAL_STATE = {
  report: null,
  year: null,
  departmentFilter: STATISTICS_DEPARTMENT_ALL,
  loading: false,
  initialized: false,
  error: null,
} satisfies Partial<AnnualReportState>

export const useAnnualReportStore = create<AnnualReportState>((set, get) => ({
  ...INITIAL_STATE,

  fetchReport: async () => {
    const { year, departmentFilter } = get()
    const request = ++latestRequest
    set({ loading: true, error: null })
    const scope = departmentFilter === STATISTICS_DEPARTMENT_ALL ? null : departmentFilter
    const res = await getAnnualReport(year, scope)
    if (request !== latestRequest) return
    if (res.success && res.data) {
      set({ report: res.data, year: res.data.year, loading: false, initialized: true })
    } else {
      set({
        error: res.message ?? 'The annual report could not be loaded',
        loading: false,
        initialized: true,
      })
    }
  },

  setYear: async (year) => {
    set({ year })
    await get().fetchReport()
  },

  setDepartmentFilter: async (department) => {
    set({ departmentFilter: department })
    await get().fetchReport()
  },

  reset: () => {
    latestRequest += 1
    set(INITIAL_STATE)
  },
}))
