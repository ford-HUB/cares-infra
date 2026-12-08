import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { ContentShell } from '../../components/portal/ui/content-shell'
import { MonthlyReportPipeline } from '../../components/monthly-report/monthly-report-pipeline'
import { MonthlyReportToolbar } from '../../components/monthly-report/monthly-report-toolbar'
import { ReportReviewPanel } from '../../components/monthly-report/report-review-panel'
import { ReportSubmissionList } from '../../components/monthly-report/report-submission-list'
import { DocumentPreviewModal } from '../../components/monthly-report/ui/document-preview-modal'
import { MonthlyReportPipelineSkeleton } from '../../components/monthly-report/ui/monthly-report-pipeline-skeleton'
import { DepartmentFilterDialog } from '../../components/monthly-report/ui/department-filter-dialog'
import { ReportFetchError } from '../../components/monthly-report/ui/report-fetch-error'
import { ReviewDecisionModal } from '../../components/monthly-report/ui/review-decision-modal'
import {
  DEPARTMENT_ORDER,
  PERIOD_FILTER_ALL,
  REPORT_STATUS_FILTER_ALL,
  REPORT_STATUS_RANK,
  type ReportStatusFilter,
} from '../../constants/monthly-report'
import { PORTAL_PERMISSION } from '../../constants/portal-permissions'
import { useMonthlyReportScope } from '../../hooks/use-monthly-report-scope'
import { usePermission, useSuspension } from '../../store/auth-store'
import { useMonthlyReportStore } from '../../store/monthly-report-store'
import type { MonthlyReportCounts, ReportDepartment } from '../../types/monthly-report'

export function QueueReviewerPage() {
  // Without it the queue is read-only.
  const canPublish = usePermission(PORTAL_PERMISSION.REPORTS_PUBLISH)
  const publishSuspension = useSuspension(PORTAL_PERMISSION.REPORTS_PUBLISH)

  const {
    reports,
    scoped,
    periods,
    period,
    setPeriod,
    search,
    setSearch,
    loading,
    initialized,
    error,
    fetchReports,
  } = useMonthlyReportScope()

  const decide = useMonthlyReportStore((s) => s.decide)

  const [status, setStatus] = useState<ReportStatusFilter>(REPORT_STATUS_FILTER_ALL)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [previewDocumentId, setPreviewDocumentId] = useState<string | null>(null)
  const [decision, setDecision] = useState<'approved' | 'returned' | null>(null)
  const [saving, setSaving] = useState(false)
  const [departments, setDepartments] = useState<ReportDepartment[]>([])
  const [departmentFilterOpen, setDepartmentFilterOpen] = useState(false)

  // Per college under the search and period, so the dialog shows what each tick would add.
  const departmentCounts = useMemo(() => {
    const tally = Object.fromEntries(DEPARTMENT_ORDER.map((one) => [one, 0])) as Record<
      ReportDepartment,
      number
    >
    scoped.forEach((report) => {
      if (report.status !== 'approved') tally[report.department] += 1
    })
    return tally
  }, [scoped])

  // The pipeline counts follow the department filter too, so they agree with the list.
  const inDepartments = useMemo(
    () =>
      departments.length === 0
        ? scoped
        : scoped.filter((report) => departments.includes(report.department)),
    [scoped, departments],
  )

  const inQueue = useMemo(
    () => inDepartments.filter((report) => report.status !== 'approved'),
    [inDepartments],
  )

  const counts = useMemo<MonthlyReportCounts>(
    () => ({
      total: inQueue.length,
      underReview: inQueue.filter((report) => report.status === 'under_review').length,
      returned: inQueue.filter((report) => report.status === 'returned').length,
      approved: inDepartments.filter((report) => report.status === 'approved').length,
    }),
    [inQueue, inDepartments],
  )

  const queue = useMemo(
    () =>
      inQueue
        .filter(
          (report) => status === REPORT_STATUS_FILTER_ALL || report.status === status,
        )
        .sort((a, b) => {
          const byStatus = REPORT_STATUS_RANK[a.status] - REPORT_STATUS_RANK[b.status]
          if (byStatus !== 0) return byStatus
          return b.submittedAt.localeCompare(a.submittedAt)
        }),
    [inQueue, status],
  )

  // Read from the store so decisions show immediately; falls back to the first row.
  const selected = queue.find((report) => report.id === selectedId) ?? queue[0] ?? null

  const runMutation = async (action: () => Promise<void>, message: string) => {
    setSaving(true)
    try {
      await action()
      toast.success(message)
    } catch {
      toast.error('The report could not be updated')
    } finally {
      setSaving(false)
    }
  }

  const handleDecision = (note: string) => {
    if (!selected || !decision) return
    void runMutation(
      () => decide(selected.id, { decision, note }),
      decision === 'approved'
        ? `${selected.reference} approved and filed under ${selected.department}`
        : `${selected.reference} returned to ${selected.submittedBy.name}`,
    ).then(() => setDecision(null))
  }

  return (
    <ContentShell variant="full" className="flex h-full flex-col">
      <MonthlyReportToolbar
        title="Queue Reviewer"
        description="Monthly and annual reports submitted by coordinators, waiting on your decision."
        noun="submissions"
        period={period}
        periods={periods}
        shown={queue.length}
        total={reports.filter((report) => report.status !== 'approved').length}
        initialized={initialized}
        onPeriodChange={setPeriod}
      />

      {error && <ReportFetchError message={error} onRetry={() => void fetchReports()} />}

      {initialized ? (
        <MonthlyReportPipeline
          counts={counts}
          period={period === PERIOD_FILTER_ALL ? null : period}
          status={status}
          onStatusChange={setStatus}
        />
      ) : (
        <MonthlyReportPipelineSkeleton />
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        <div className="flex min-h-0 shrink-0 flex-col lg:w-80 xl:w-96">
          <ReportSubmissionList
            reports={queue}
            loading={loading}
            initialized={initialized}
            errored={Boolean(error)}
            selectedId={selected?.id}
            onSelect={(report) => setSelectedId(report.id)}
            search={search}
            onSearchChange={setSearch}
            departments={departments}
            onOpenDepartmentFilter={() => setDepartmentFilterOpen(true)}
          />
        </div>

        <ReportReviewPanel
          report={selected}
          initialized={initialized}
          saving={saving}
          onOpenDocument={(document) => setPreviewDocumentId(document.id)}
          onApprove={canPublish ? () => setDecision('approved') : undefined}
          onReturn={canPublish ? () => setDecision('returned') : undefined}
          publishSuspension={publishSuspension}
        />
      </div>

      {previewDocumentId && selected && (
        <DocumentPreviewModal
          key={previewDocumentId}
          report={selected}
          initialDocumentId={previewDocumentId}
          onClose={() => setPreviewDocumentId(null)}
        />
      )}

      <DepartmentFilterDialog
        open={departmentFilterOpen}
        selected={departments}
        counts={departmentCounts}
        onOpenChange={setDepartmentFilterOpen}
        onApply={(next) => {
          setDepartments(next)
          setDepartmentFilterOpen(false)
        }}
      />

      {decision && selected && (
        <ReviewDecisionModal
          // Keyed by report so the note never carries over.
          key={`${selected.id}-${decision}`}
          report={selected}
          decision={decision}
          saving={saving}
          onClose={() => setDecision(null)}
          onSubmit={handleDecision}
        />
      )}
    </ContentShell>
  )
}
