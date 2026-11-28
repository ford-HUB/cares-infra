import { useState } from 'react'
import dayjs from 'dayjs'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { DOWNTIME_NOTICE_DRAFT_KEY } from '../../../constants/maintenance'
import { usePersistFormDraft, useRestoredFormDraft } from '../../../hooks/use-form-draft'
import type { MaintenanceMode } from '../../../types/maintenance'
import { clearFormDraft } from '../../../utils/form-draft'

interface DowntimeNoticeDialogProps {
  /** `null` keeps the dialog closed. */
  mode: MaintenanceMode | null
  saving: boolean
  onClose: () => void
  /** Resolves `true` once saved; the local draft is only dropped then. */
  onSubmit: (
    patch: Pick<MaintenanceMode, 'message' | 'allowAdmins' | 'estimatedEndAt'>,
  ) => Promise<boolean>
}

/** The fields as typed, before trimming or ISO conversion; this is what a draft stores. */
interface DowntimeNoticeFormValues {
  message: string
  allowAdmins: boolean
  estimatedEndAt: string
}

/** `datetime-local` wants wall-clock text, not an ISO instant. */
const toLocalInput = (iso: string | null) =>
  iso ? dayjs(iso).format('YYYY-MM-DDTHH:mm') : ''

const toFormValues = (mode: MaintenanceMode | null): DowntimeNoticeFormValues => ({
  message: mode?.message ?? '',
  allowAdmins: mode?.allowAdmins ?? true,
  estimatedEndAt: toLocalInput(mode?.estimatedEndAt ?? null),
})

/** Edited apart from the switch, so the wording can be settled ahead of downtime. */
export function DowntimeNoticeDialog({
  mode,
  saving,
  onClose,
  onSubmit,
}: DowntimeNoticeDialogProps) {
  // The parent remounts this dialog on every open (via `key`), so these are read once per open.
  const draftKey = mode ? DOWNTIME_NOTICE_DRAFT_KEY : null
  const [baseline] = useState(() => toFormValues(mode))
  const initial = useRestoredFormDraft(draftKey, baseline)

  const [message, setMessage] = useState(initial.message)
  const [allowAdmins, setAllowAdmins] = useState(initial.allowAdmins)
  const [estimatedEndAt, setEstimatedEndAt] = useState(initial.estimatedEndAt)

  // Keeps what is typed so an accidental close (X, Esc, clicking outside) loses nothing.
  usePersistFormDraft<DowntimeNoticeFormValues>(
    draftKey,
    { message, allowAdmins, estimatedEndAt },
    baseline,
  )

  if (!mode) return null

  /** Cancel is the deliberate way out, so it throws the draft away. */
  const discard = () => {
    clearFormDraft(DOWNTIME_NOTICE_DRAFT_KEY)
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Downtime notice</DialogTitle>
          <DialogDescription>
            Shown on every closed surface in place of the app. Say what is happening and
            when it ends — that is what stops the support tickets.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="downtime-message">Message</Label>
            <Textarea
              id="downtime-message"
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="CARES is briefly offline for scheduled maintenance…"
            />
            <p className="text-[12px] text-gray-500">
              Volunteers read this on their phones. Tell them whether their offline
              attendance is safe.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="downtime-eta">Expected back at</Label>
            <Input
              id="downtime-eta"
              type="datetime-local"
              value={estimatedEndAt}
              onChange={(event) => setEstimatedEndAt(event.target.value)}
            />
            <p className="text-[12px] text-gray-500">
              Leave empty only if you truly cannot say — an open-ended notice reads as
              an outage.
            </p>
          </div>

          <div className="flex items-start justify-between gap-4 border-t border-gray-100 pt-4">
            <div className="min-w-0">
              <Label htmlFor="downtime-allow-admins">Admins keep portal access</Label>
              <p className="mt-0.5 text-[12px] text-gray-500">
                Off means the switch locks you out too — you would need the server to
                turn it back on.
              </p>
            </div>
            <Switch
              id="downtime-allow-admins"
              checked={allowAdmins}
              onCheckedChange={setAllowAdmins}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={discard} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={() =>
              void onSubmit({
                message: message.trim(),
                allowAdmins,
                estimatedEndAt: estimatedEndAt
                  ? new Date(estimatedEndAt).toISOString()
                  : null,
              }).then((saved) => {
                if (saved) clearFormDraft(DOWNTIME_NOTICE_DRAFT_KEY)
              })
            }
            disabled={saving || message.trim().length === 0}
          >
            {saving && <Loader2 className="animate-spin" />}
            Save notice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
