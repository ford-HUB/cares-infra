import { useCallback, useRef } from 'react'
import toast from 'react-hot-toast'
import { listCertificateRecipients } from '../services/shared/deployed-certificate-service'
import type { DeployedCertificate } from '../types/deployed-certificate'
import { exportCertificateRecipientsCsv } from '../utils/export-certificate-recipients-csv'
import { exportCertificateSheetsPdf } from '../utils/export-certificate-sheets-pdf'

const NOTHING_ISSUED = 'No certificates have been issued on this deployment yet'

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

/** Recipient list (CSV) and every issued sheet (one PDF) for a deployment. */
export function useCertificateDownloads() {
  // One sheet run per deployment; drawing hundreds of pages twice helps nobody.
  const drawing = useRef(new Set<string>())

  const exportRecipients = useCallback(async (deployment: DeployedCertificate) => {
    try {
      const recipients = await listCertificateRecipients(deployment.id)
      if (recipients.length === 0) {
        toast(NOTHING_ISSUED)
        return
      }
      exportCertificateRecipientsCsv(deployment, recipients)
    } catch (error) {
      toast.error(messageOf(error, 'Recipients could not be loaded'))
    }
  }, [])

  const downloadSheets = useCallback(async (deployment: DeployedCertificate) => {
    if (drawing.current.has(deployment.id)) {
      toast('These sheets are already being prepared')
      return
    }
    drawing.current.add(deployment.id)
    const progress = toast.loading(`Preparing sheets · ${deployment.event.name}`)

    try {
      const recipients = await listCertificateRecipients(deployment.id)
      if (recipients.length === 0) {
        toast(NOTHING_ISSUED, { id: progress })
        return
      }

      await exportCertificateSheetsPdf(deployment, recipients, (done, total) =>
        toast.loading(`Drawing sheet ${done} of ${total}`, { id: progress }),
      )
      toast.success(
        `${recipients.length} sheet${recipients.length === 1 ? '' : 's'} downloaded`,
        { id: progress },
      )
    } catch (error) {
      toast.error(messageOf(error, 'The sheets could not be drawn'), { id: progress })
    } finally {
      drawing.current.delete(deployment.id)
    }
  }, [])

  return { exportRecipients, downloadSheets }
}
