import dayjs from 'dayjs'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  EVENT_STATUS_FILTERS,
  EVENT_TIME_FILTERS,
  matchesEventStatusFilter,
  matchesEventTimeFilter,
  type EventStatusFilter,
  type EventTimeFilter,
} from '../../constants/event-filters'
import { isEventInDepartment, isInHousekeeping } from '../../constants/event'
import type { EventSortKey } from '../../constants/manage-events'
import { PORTAL_PERMISSION } from '../../constants/portal-permissions'
import { ContentShell } from '../portal/ui/content-shell'
import { usePermission, usePortalRole, useSuspension } from '../../store/auth-store'
import { usePageSearch } from '../../hooks/use-page-search'
import { useRegisteredCounts } from '../../hooks/use-registered-counts'
import { useEventStore } from '../../store/event-store'
import { useProfileStore } from '../../store/profile-store'
import type { EventTableRow } from '../../types/event'
import { exportEventsPdf } from '../../utils/export-events-pdf'
import { CancelEventModal } from './modals/cancel-event-modal'
import { DeleteEventModal } from './modals/delete-event-modal'
import { ReopenEventModal } from './modals/reopen-event-modal'
import { EventDetailModal, formatEventRow } from './modals/event-detail-modal'
import { EventFormModal } from './modals/event-form-modal'
import { EventActionsMenu } from './ui/event-actions-menu'
import { ManageEventsTable } from './ui/manage-events-table'
import { ManageEventsTabs, type ManageEventsTab } from './ui/manage-events-tabs'
import { ManageEventsToolbar } from './ui/manage-events-toolbar'

interface ActionMenuState {
  eventId: number
  anchor: DOMRect
}

export function ManageEvents() {
  const { events, loading, initialized, error, fetchEvents, removeEvent, cancelEvent, reopenEvent } =
    useEventStore()

  // Coordinators are scoped to their profile's college: list filtered, category/department pinned.
  const isCoordinator = usePortalRole() === 'coordinator'
  const profileDepartment = useProfileStore((s) => s.profile?.department)
  const profileInitialized = useProfileStore((s) => s.initialized)
  const ensureProfile = useProfileStore((s) => s.ensureProfile)
  const lockedDepartment = isCoordinator ? (profileDepartment ?? '') : undefined

  // Each write is its own Access Control right; controls without one aren't drawn. Cancel rides on edit.
  const canCreate = usePermission(PORTAL_PERMISSION.EVENTS_CREATE)
  const canUpdate = usePermission(PORTAL_PERMISSION.EVENTS_UPDATE)
  const canDelete = usePermission(PORTAL_PERMISSION.EVENTS_DELETE)
  // Suspended rights stay on screen, locked and red, with the reason on hover.
  const createSuspension = useSuspension(PORTAL_PERMISSION.EVENTS_CREATE)
  const updateSuspension = useSuspension(PORTAL_PERMISSION.EVENTS_UPDATE)
  const deleteSuspension = useSuspension(PORTAL_PERMISSION.EVENTS_DELETE)

  useEffect(() => {
    if (isCoordinator) void ensureProfile()
  }, [ensureProfile, isCoordinator])

  const [searchTerm, setSearchTerm] = usePageSearch()
  const [selectedType, setSelectedType] = useState('')
  const [timeFilter, setTimeFilter] = useState<EventTimeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<EventStatusFilter>('all')
  const [sortConfig, setSortConfig] = useState<{
    key: EventSortKey | null
    direction: 'asc' | 'desc'
  }>({ key: null, direction: 'asc' })
  const [page, setPage] = useState(1)
  const [tab, setTab] = useState<ManageEventsTab>('events')

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editRow, setEditRow] = useState<EventTableRow | null>(null)
  const [detailRow, setDetailRow] = useState<EventTableRow | null>(null)
  const [deleteState, setDeleteState] = useState<{
    isOpen: boolean
    eventName: string
    eventId: number | null
  }>({ isOpen: false, eventName: '', eventId: null })
  const [cancelState, setCancelState] = useState<{
    isOpen: boolean
    eventName: string
    eventCode: number | null
  }>({ isOpen: false, eventName: '', eventCode: null })
  const [reopenRow, setReopenRow] = useState<EventTableRow | null>(null)
  const [reopening, setReopening] = useState(false)
  const reopenCounts = useRegisteredCounts(reopenRow?.event_id ?? null)
  const [actionMenu, setActionMenu] = useState<ActionMenuState | null>(null)

  useEffect(() => {
    void fetchEvents()
  }, [fetchEvents])

  const allRows = useMemo(() => events.map(formatEventRow), [events])

  /** Scoped here, not in the table, so every consumer (types, counts, actions, modals) sees only this college. */
  const scopedRows = useMemo(() => {
    if (!isCoordinator) return allRows
    const scope = profileDepartment?.trim() ?? ''
    // No profile yet means no scope; showing every college meanwhile would leak.
    if (!scope) return []
    return allRows.filter((row) => isEventInDepartment(row.department, scope))
  }, [allRows, isCoordinator, profileDepartment])

  /** Closed events past the buffer leave the main list for the Housekeeping tab. */
  const housekeepingRows = useMemo(
    () => scopedRows.filter((row) => isInHousekeeping(row.rawEvent)),
    [scopedRows],
  )
  const rows = useMemo(
    () =>
      tab === 'housekeeping'
        ? housekeepingRows
        : scopedRows.filter((row) => !isInHousekeeping(row.rawEvent)),
    [scopedRows, housekeepingRows, tab],
  )

  const eventTypes = useMemo(() => [...new Set(rows.map((e) => e.type))].sort(), [rows])

  const upcomingCount = useMemo(
    () => rows.filter((row) => row.status === 'Upcoming').length,
    [rows],
  )

  const hasActiveFilters =
    Boolean(searchTerm) ||
    Boolean(selectedType) ||
    timeFilter !== 'all' ||
    statusFilter !== 'all'

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedType('')
    setTimeFilter('all')
    setStatusFilter('all')
  }

  const filteredEvents = useMemo(() => {
    let filtered = rows.filter((event) => {
      const term = searchTerm.toLowerCase()
      const matchesSearch =
        !term ||
        event.title.toLowerCase().includes(term) ||
        event.location.toLowerCase().includes(term) ||
        event.organizer.toLowerCase().includes(term) ||
        String(event.event_id).includes(term)
      const matchesType = !selectedType || event.type === selectedType
      const matchesTime = matchesEventTimeFilter(event.rawEvent, timeFilter)
      const matchesStatus = matchesEventStatusFilter(event.status, statusFilter)
      return matchesSearch && matchesType && matchesTime && matchesStatus
    })

    if (sortConfig.key) {
      filtered = [...filtered].sort((a, b) => {
        let aVal: string | number | Date = a[sortConfig.key!] as string | number
        let bVal: string | number | Date = b[sortConfig.key!] as string | number
        if (sortConfig.key === 'date') {
          aVal = dayjs(a.date, 'DD/MM/YYYY').toDate()
          bVal = dayjs(b.date, 'DD/MM/YYYY').toDate()
        }
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
    }

    return filtered
  }, [rows, searchTerm, selectedType, timeFilter, statusFilter, sortConfig])

  /** Filter changes re-page from the top. */
  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value)
      setPage(1)
    }

  const handleSort = (key: EventSortKey) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
    setPage(1)
  }

  const openActionMenu = (event: EventTableRow, button: HTMLButtonElement) => {
    setActionMenu((current) =>
      current?.eventId === event.id
        ? null
        : { eventId: event.id, anchor: button.getBoundingClientRect() },
    )
  }

  const closeActionMenu = useCallback(() => setActionMenu(null), [])

  const activeMenuEvent = actionMenu
    ? filteredEvents.find((e) => e.id === actionMenu.eventId)
    : null

  const handleCancel = async () => {
    if (!cancelState.eventCode) return
    await cancelEvent(cancelState.eventCode)
    setCancelState({ isOpen: false, eventName: '', eventCode: null })
  }

  const handleReopen = async () => {
    if (!reopenRow || reopening) return
    setReopening(true)
    await reopenEvent(reopenRow.event_id)
    setReopening(false)
    setReopenRow(null)
  }

  /** Exports the list as shown: same rows, same order, filters spelled out. */
  const handleExport = () => {
    exportEventsPdf(filteredEvents, {
      scopeLabel: isCoordinator ? (profileDepartment ?? undefined) : undefined,
      total: rows.length,
      filters: [
        { label: 'Search', value: searchTerm.trim() },
        {
          label: 'Time',
          value:
            timeFilter === 'all'
              ? ''
              : (EVENT_TIME_FILTERS.find((f) => f.value === timeFilter)?.label ?? timeFilter),
        },
        {
          label: 'Status',
          value:
            statusFilter === 'all'
              ? ''
              : (EVENT_STATUS_FILTERS.find((f) => f.value === statusFilter)?.label ??
                statusFilter),
        },
        { label: 'Type', value: selectedType },
      ],
    })
  }

  const handleDelete = async () => {
    if (!deleteState.eventId) return
    const ok = await removeEvent(deleteState.eventId)
    if (ok) setDeleteState({ isOpen: false, eventName: '', eventId: null })
  }

  return (
    <ContentShell variant="full" className="flex h-full flex-col">
      <ManageEventsTabs
        tab={tab}
        eventsCount={scopedRows.length - housekeepingRows.length}
        housekeepingCount={housekeepingRows.length}
        initialized={initialized && (!isCoordinator || profileInitialized)}
        onChange={(next) => {
          setTab(next)
          setPage(1)
          setActionMenu(null)
        }}
      />
      <ManageEventsToolbar
        search={searchTerm}
        time={timeFilter}
        status={statusFilter}
        type={selectedType}
        types={eventTypes}
        shown={filteredEvents.length}
        total={rows.length}
        upcoming={upcomingCount}
        hasActiveFilters={hasActiveFilters}
        initialized={initialized && (!isCoordinator || profileInitialized)}
        scopeLabel={
          isCoordinator ? (profileDepartment ?? 'No department assigned') : undefined
        }
        onSearchChange={resetToFirstPage(setSearchTerm)}
        onTimeChange={resetToFirstPage(setTimeFilter)}
        onStatusChange={resetToFirstPage(setStatusFilter)}
        onTypeChange={resetToFirstPage(setSelectedType)}
        onClearFilters={() => {
          clearFilters()
          setPage(1)
        }}
        onExport={handleExport}
        onCreate={canCreate && tab === 'events' ? () => setShowCreateModal(true) : undefined}
        createSuspension={tab === 'events' ? createSuspension : undefined}
      />

      {error && (
        <p className="mb-2 shrink-0 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">
          {error}
        </p>
      )}

      <ManageEventsTable
        events={filteredEvents}
        loading={loading}
        initialized={initialized && (!isCoordinator || profileInitialized)}
        page={page}
        sortConfig={sortConfig}
        hasActiveFilters={hasActiveFilters}
        onPageChange={setPage}
        onSort={handleSort}
        onView={setDetailRow}
        onOpenActions={openActionMenu}
        activeActionsEventId={actionMenu?.eventId ?? null}
        onClearFilters={() => {
          clearFilters()
          setPage(1)
        }}
        onCreate={canCreate && tab === 'events' ? () => setShowCreateModal(true) : undefined}
      />

      {actionMenu && activeMenuEvent && (
        <EventActionsMenu
          event={activeMenuEvent}
          anchor={actionMenu.anchor}
          onClose={closeActionMenu}
          onView={setDetailRow}
          updateSuspension={updateSuspension}
          deleteSuspension={deleteSuspension}
          onEdit={canUpdate ? setEditRow : undefined}
          onCancel={
            canUpdate
              ? (event) =>
                  setCancelState({
                    isOpen: true,
                    eventName: event.title,
                    eventCode: event.event_id,
                  })
              : undefined
          }
          onReopen={canUpdate ? setReopenRow : undefined}
          onDelete={
            canDelete
              ? (event) =>
                  setDeleteState({
                    isOpen: true,
                    eventName: event.title,
                    eventId: event.id,
                  })
              : undefined
          }
        />
      )}

      {showCreateModal && (
        <EventFormModal
          mode="create"
          lockedDepartment={lockedDepartment}
          onClose={() => setShowCreateModal(false)}
          onSaved={() => void fetchEvents()}
        />
      )}

      {editRow && (
        <EventFormModal
          mode="edit"
          eventId={editRow.event_id}
          lockedDepartment={lockedDepartment}
          defaultValues={{
            title: editRow.rawEvent.title,
            description: editRow.rawEvent.description,
            event_started: editRow.rawEvent.event_started,
            event_ended: editRow.rawEvent.event_ended,
            location: editRow.rawEvent.location,
            max_participants: editRow.rawEvent.max_participants,
            organizer_name: editRow.rawEvent.organizer_name,
            category: editRow.rawEvent.category,
            department: editRow.rawEvent.department,
            specified_category: editRow.rawEvent.specified_category,
            event_images:
              editRow.rawEvent.event_images ??
              (editRow.rawEvent.event_image ? [editRow.rawEvent.event_image] : []),
            beneficiary_applicable: editRow.rawEvent.beneficiary_applicable,
            max_beneficiaries: editRow.rawEvent.max_beneficiaries,
            funds_donation: editRow.rawEvent.funds_donation,
            goods_donation: editRow.rawEvent.goods_donation,
            goods_types: editRow.rawEvent.goods_types ?? [],
            geojson: editRow.rawEvent.geojson,
            area_sqm: editRow.rawEvent.area_sqm,
            marker_lat: editRow.rawEvent.marker_lat,
            marker_lng: editRow.rawEvent.marker_lng,
          }}
          onClose={() => setEditRow(null)}
          onSaved={() => void fetchEvents()}
        />
      )}

      {detailRow && (
        <EventDetailModal event={detailRow} onClose={() => setDetailRow(null)} />
      )}

      <CancelEventModal
        isOpen={cancelState.isOpen}
        eventName={cancelState.eventName}
        onClose={() => setCancelState({ isOpen: false, eventName: '', eventCode: null })}
        onConfirm={() => void handleCancel()}
      />

      <ReopenEventModal
        isOpen={reopenRow !== null}
        eventName={reopenRow?.title ?? ''}
        counts={reopenCounts}
        loading={reopening}
        onClose={() => setReopenRow(null)}
        onConfirm={() => void handleReopen()}
      />

      <DeleteEventModal
        isOpen={deleteState.isOpen}
        eventName={deleteState.eventName}
        onClose={() => setDeleteState({ isOpen: false, eventName: '', eventId: null })}
        onConfirm={() => void handleDelete()}
      />
    </ContentShell>
  )
}
