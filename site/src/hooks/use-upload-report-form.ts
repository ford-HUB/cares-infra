import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { formatFileSize } from '../constants/formatting'
import {
  REPORT_DOCUMENT_MAX_BYTES,
  REPORT_DOCUMENT_MAX_COUNT,
  reportDepartmentFor,
  reportDocumentKindFor,
  type UploadReportStep,
} from '../constants/monthly-report'
import { parseApiError } from '../services/api-client'
import { useAuthStore } from '../store/auth-store'
import { useMonthlyReportStore } from '../store/monthly-report-store'
import { useProfileStore } from '../store/profile-store'
import type { ReportDocumentKind } from '../types/monthly-report'
import {
  uploadReportDefaultValues,
  uploadReportSchema,
  type UploadReportFormValues,
} from '../validators/upload-report-schema'

/** Read into a data URL on pick, so submit is one JSON body. */
export interface UploadAttachment {
  id: string
  file: File
  kind: ReportDocumentKind
  progress: number
  content: string | null
  error: string | null
}

const DETAILS_FIELDS = ['periodType', 'title', 'period', 'summary'] as const

function attachmentId(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`
}

export function useUploadReportForm() {
  const user = useAuthStore((s) => s.user)
  const reports = useMonthlyReportStore((s) => s.reports)
  const submit = useMonthlyReportStore((s) => s.submit)

  // Locked to the coordinator's own college; the server files it there whatever is sent.
  const profileDepartment = useProfileStore((s) => s.profile?.department)
  const profileInitialized = useProfileStore((s) => s.initialized)
  const ensureProfile = useProfileStore((s) => s.ensureProfile)
  useEffect(() => {
    void ensureProfile()
  }, [ensureProfile])
  const department = reportDepartmentFor(profileDepartment)

  const [step, setStep] = useState<UploadReportStep>('details')
  const [attachments, setAttachments] = useState<UploadAttachment[]>([])
  const [submitting, setSubmitting] = useState(false)

  const form = useForm<UploadReportFormValues>({
    resolver: zodResolver(uploadReportSchema),
    defaultValues: uploadReportDefaultValues,
  })

  const mine = useMemo(() => {
    const email = user?.email.trim().toLowerCase()
    if (!email) return []
    return reports
      .filter((report) => report.submittedBy.email.trim().toLowerCase() === email)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }, [reports, user?.email])

  const patchAttachment = (id: string, patch: Partial<UploadAttachment>) =>
    setAttachments((current) =>
      current.map((one) => (one.id === id ? { ...one, ...patch } : one)),
    )

  const readAttachment = (attachment: UploadAttachment) => {
    const reader = new FileReader()
    reader.onprogress = (event) => {
      if (!event.lengthComputable) return
      patchAttachment(attachment.id, {
        progress: Math.min(99, Math.round((event.loaded / event.total) * 100)),
      })
    }
    reader.onload = () =>
      patchAttachment(attachment.id, { progress: 100, content: String(reader.result) })
    reader.onerror = () =>
      patchAttachment(attachment.id, {
        progress: 0,
        error: 'This file could not be read — remove it and try again.',
      })
    reader.readAsDataURL(attachment.file)
  }

  const addFiles = (picked: FileList | File[]) => {
    const accepted: UploadAttachment[] = []
    let count = attachments.length

    for (const file of Array.from(picked)) {
      if (count >= REPORT_DOCUMENT_MAX_COUNT) {
        toast.error(`Up to ${REPORT_DOCUMENT_MAX_COUNT} files per report`)
        break
      }
      const kind = reportDocumentKindFor(file)
      if (!kind) {
        toast.error(`${file.name} is not a PDF, Word document or image`)
        continue
      }
      if (file.size > REPORT_DOCUMENT_MAX_BYTES) {
        toast.error(`${file.name} is over ${formatFileSize(REPORT_DOCUMENT_MAX_BYTES)}`)
        continue
      }
      const id = attachmentId(file)
      if (attachments.some((one) => one.id === id) || accepted.some((one) => one.id === id)) {
        continue
      }
      accepted.push({ id, file, kind, progress: 0, content: null, error: null })
      count += 1
    }

    if (accepted.length === 0) return
    setAttachments((current) => [...current, ...accepted])
    accepted.forEach(readAttachment)
  }

  const removeFile = (id: string) =>
    setAttachments((current) => current.filter((one) => one.id !== id))

  const goToFiles = async () => {
    if (!department) return
    const valid = await form.trigger([...DETAILS_FIELDS])
    if (valid) setStep('files')
  }

  const goToDetails = () => setStep('details')

  const ready = attachments.filter((one) => one.content !== null)
  const stillReading = attachments.some((one) => one.content === null && !one.error)
  const canSubmit = Boolean(department) && ready.length > 0 && !stillReading && !submitting

  const onSubmit = form.handleSubmit(async (values) => {
    if (ready.length === 0) {
      toast.error('Attach at least one report file')
      return
    }

    setSubmitting(true)
    try {
      const created = await submit({
        title: values.title,
        periodType: values.periodType,
        period: values.period,
        summary: values.summary,
        documents: ready.map((one) => ({ fileName: one.file.name, content: one.content! })),
      })

      toast.success(`${created.reference} sent to the director for review`)
      // The next upload is most likely the same kind.
      form.reset({ ...uploadReportDefaultValues, periodType: values.periodType })
      setAttachments([])
      setStep('details')
    } catch (error) {
      toast.error(parseApiError(error))
    } finally {
      setSubmitting(false)
    }
  })

  return {
    form,
    department,
    profileDepartment,
    profileInitialized,
    step,
    attachments,
    submitting,
    canSubmit,
    mine,
    addFiles,
    removeFile,
    goToFiles,
    goToDetails,
    onSubmit,
  }
}
