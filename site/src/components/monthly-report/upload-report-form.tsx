import { ArrowLeft, ArrowRight, Building2, Check, Lock, Send } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import {
  DEPARTMENT_LABELS,
  REPORT_PERIOD_TYPE_LABELS,
  REPORT_PERIOD_TYPE_ORDER,
  REPORT_SUMMARY_MAX_LENGTH,
  UPLOAD_REPORT_STEPS,
  annualReportYears,
} from '../../constants/monthly-report'
import type { ReportPeriodType } from '../../types/monthly-report'
import type { useUploadReportForm } from '../../hooks/use-upload-report-form'
import { UploadFilesStep } from './ui/upload-files-step'

type UploadReportFormProps = ReturnType<typeof useUploadReportForm>

const inputClass =
  'h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px] text-gray-800 focus:border-transparent focus:ring-2 focus:ring-[var(--cares-primary)] focus:outline-none disabled:bg-gray-50'

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-medium text-gray-700">{label}</span>
        {hint && <span className="text-[11px] text-gray-400">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-[11px] text-red-600">{error}</span>}
    </label>
  )
}

const secondaryButtonClass =
  'inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-[13px] font-medium text-gray-700 transition-colors hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60'

const primaryButtonClass =
  'inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--cares-primary)] px-4 text-[13px] font-semibold text-white transition-colors hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60'

/** Details are validated before the upload step, and files are read as picked, so Submit is one press. */
export function UploadReportForm({
  form,
  department,
  profileDepartment,
  profileInitialized,
  step,
  attachments,
  submitting,
  canSubmit,
  addFiles,
  removeFile,
  goToFiles,
  goToDetails,
  onSubmit,
}: UploadReportFormProps) {
  const { errors } = form.formState
  const summary = form.watch('summary')
  const periodType = form.watch('periodType')
  const annual = periodType === 'annual'

  const changePeriodType = (next: ReportPeriodType) => {
    if (next === periodType) return
    form.setValue('periodType', next)
    // A month and a year are different shapes; start the new one empty.
    form.setValue('period', '')
    form.clearErrors('period')
  }
  const stepIndex = UPLOAD_REPORT_STEPS.findIndex((one) => one.key === step)

  return (
    <form
      onSubmit={onSubmit}
      className="flex min-h-0 flex-col overflow-hidden rounded-xl bg-white ring-1 ring-gray-200"
    >
      <header className="shrink-0 border-b border-gray-100 px-4 py-3">
        <ol className="flex items-center gap-2">
          {UPLOAD_REPORT_STEPS.map((one, index) => {
            const done = index < stepIndex
            const active = index === stepIndex
            return (
              <li key={one.key} className="flex items-center gap-2">
                {index > 0 && <span aria-hidden className="h-px w-6 bg-gray-200" />}
                <span
                  aria-current={active ? 'step' : undefined}
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums',
                    active && 'bg-[var(--cares-primary)] text-white',
                    done && 'bg-emerald-50 text-emerald-700',
                    !active && !done && 'bg-gray-100 text-gray-400',
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span
                  className={cn(
                    'text-[12px] font-medium',
                    active ? 'text-gray-900' : 'text-gray-400',
                  )}
                >
                  {one.label}
                </span>
              </li>
            )
          })}
        </ol>
      </header>

      {step === 'details' ? (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <p className="text-[12px] text-gray-500">
            Sent straight to the director once submitted. If it comes back, upload a
            corrected copy as a new report.
          </p>

          {profileInitialized && !department && (
            <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              {profileDepartment
                ? `Your profile's department (${profileDepartment}) is not a college that reports are filed under. Ask a director to correct it, then upload.`
                : 'No department is set on your profile yet. Set it in your profile, then upload.'}
            </p>
          )}

          <div>
            <span className="mb-1 block text-[12px] font-medium text-gray-700">Report type</span>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={periodType}
              onValueChange={(value) => value && changePeriodType(value as ReportPeriodType)}
              disabled={submitting}
              aria-label="Report type"
            >
              {REPORT_PERIOD_TYPE_ORDER.map((type) => (
                <ToggleGroupItem key={type} value={type}>
                  {REPORT_PERIOD_TYPE_LABELS[type]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <Field label="Report title" error={errors.title?.message}>
            <input
              {...form.register('title')}
              disabled={submitting}
              placeholder={`e.g. CCS Community Extension — ${annual ? 'Annual' : 'Monthly'} Report`}
              className={inputClass}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            {annual ? (
              <Field label="Reporting year" error={errors.period?.message}>
                <select
                  {...form.register('period')}
                  disabled={submitting}
                  className={inputClass}
                >
                  <option value="">Pick the year</option>
                  {annualReportYears().map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field label="Reporting month" error={errors.period?.message}>
                <input
                  {...form.register('period')}
                  type="month"
                  disabled={submitting}
                  className={inputClass}
                />
              </Field>
            )}

            {/* Read-only: the report always files under the coordinator's own college. */}
            <Field label="Department" hint="From your profile">
              <div
                aria-readonly="true"
                className={cn(inputClass, 'flex items-center gap-2 bg-gray-50 text-gray-700')}
              >
                <Lock aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                <span className="truncate">
                  {department
                    ? `${department} — ${DEPARTMENT_LABELS[department]}`
                    : profileInitialized
                      ? 'Not set'
                      : 'Loading…'}
                </span>
              </div>
            </Field>
          </div>

          <Field
            label="Description"
            hint={`${summary.length}/${REPORT_SUMMARY_MAX_LENGTH}`}
            error={errors.summary?.message}
          >
            <textarea
              {...form.register('summary')}
              rows={6}
              maxLength={REPORT_SUMMARY_MAX_LENGTH}
              disabled={submitting}
              placeholder={`What the department ran this ${annual ? 'year' : 'month'}, who took part, and anything the director should know before reading the files.`}
              className={cn(inputClass, 'h-auto resize-y py-2 leading-relaxed')}
            />
          </Field>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <UploadFilesStep
            attachments={attachments}
            disabled={submitting}
            onAddFiles={addFiles}
            onRemove={removeFile}
          />
        </div>
      )}

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-100 px-4 py-3">
        {step === 'details' ? (
          <>
            <p className="text-[11px] text-gray-500">
              Step 1 of {UPLOAD_REPORT_STEPS.length} — the files come next.
            </p>
            <button
              type="button"
              disabled={submitting || !department}
              onClick={() => void goToFiles()}
              className={primaryButtonClass}
            >
              Next: upload files
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={goToDetails}
              className={secondaryButtonClass}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <button type="submit" disabled={!canSubmit} className={primaryButtonClass}>
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Submitting…' : 'Submit report'}
            </button>
          </>
        )}
      </footer>
    </form>
  )
}
