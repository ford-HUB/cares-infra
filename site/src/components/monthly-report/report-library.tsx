import { useMemo, useState } from 'react'
import { ArrowLeft, FolderOpen, FolderPlus } from 'lucide-react'
import {
  DEPARTMENT_LABELS,
  DEPARTMENT_ORDER,
  formatReportPeriod,
  formatReportPeriodShort,
} from '../../constants/monthly-report'
import type {
  LibraryFolder,
  MonthlyReport,
  ReportFolder,
} from '../../types/monthly-report'
import { FolderNameModal } from './ui/folder-name-modal'
import { ReportFileList } from './ui/report-file-list'
import { ReportFolderTile } from './ui/report-folder-tile'
import { ReportLibrarySkeleton } from './ui/report-library-skeleton'
import { ReportSearchInput } from './ui/report-search-input'

interface ReportLibraryProps {
  /** Approved reports only. */
  reports: MonthlyReport[]
  folders: ReportFolder[]
  /** Null when every period is in view. */
  period: string | null
  initialized: boolean
  saving: boolean
  onOpenDocument: (report: MonthlyReport, documentId: string) => void
  onCreateFolder: (name: string) => void
  onRenameFolder: (id: string, name: string) => void
  onDeleteFolder: (folder: LibraryFolder) => void
  onMove: (report: MonthlyReport, folderId: string | null) => void
}

/**
 * The library's one search: a folder's name, the college code a college folder
 * stands for (`CCS`), or the coordinator of any report filed in it.
 */
function folderMatches(folder: LibraryFolder, term: string): boolean {
  return (
    folder.name.toLowerCase().includes(term) ||
    (folder.department?.toLowerCase().includes(term) ?? false) ||
    folder.reports.some((report) => report.submittedBy.name.toLowerCase().includes(term))
  )
}

/**
 * Inside a folder: a report whose reference, title, coordinator or period
 * (`December 2026` or, as the rows show it, `Dec 2026`)
 * matches keeps every file; otherwise only the files whose name matches.
 */
function filterFiles(reports: MonthlyReport[], term: string): MonthlyReport[] {
  if (!term) return reports
  return reports.flatMap((report) => {
    const reportMatches =
      report.reference.toLowerCase().includes(term) ||
      report.title.toLowerCase().includes(term) ||
      report.submittedBy.name.toLowerCase().includes(term) ||
      formatReportPeriod(report.period).toLowerCase().includes(term) ||
      formatReportPeriodShort(report.period).toLowerCase().includes(term)
    if (reportMatches) return [report]
    const documents = report.documents.filter((document) =>
      document.name.toLowerCase().includes(term),
    )
    return documents.length > 0 ? [{ ...report, documents }] : []
  })
}

/** Approved reports auto-file under their college; a custom folder doesn't change which college it counts for. */
export function ReportLibrary({
  reports,
  folders,
  period,
  initialized,
  saving,
  onOpenDocument,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onMove,
}: ReportLibraryProps) {
  const [openFolderId, setOpenFolderId] = useState<string | null>(null)
  const [naming, setNaming] = useState<
    { mode: 'create' } | { mode: 'rename'; folder: LibraryFolder } | null
  >(null)
  const [folderSearch, setFolderSearch] = useState('')
  const [fileSearch, setFileSearch] = useState('')

  const openFolderById = (id: string | null) => {
    setOpenFolderId(id)
    setFileSearch('')
  }

  /** A report is in at most one folder, so this is the whole map. */
  const folderOf = useMemo(() => {
    const map = new Map<string, string>()
    folders.forEach((folder) =>
      folder.reportIds.forEach((reportId) => map.set(reportId, folder.id)),
    )
    return map
  }, [folders])

  const customFolders = useMemo<LibraryFolder[]>(
    () =>
      folders.map((folder) => {
        const inFolder = reports.filter((report) => folderOf.get(report.id) === folder.id)
        return {
          id: folder.id,
          name: folder.name,
          kind: 'custom' as const,
          reports: inFolder,
        }
      }),
    [folders, reports, folderOf],
  )

  // College folders exclude reports filed elsewhere, so none is listed twice.
  const departmentFolders = useMemo<LibraryFolder[]>(
    () =>
      DEPARTMENT_ORDER.map((department) => {
        const inFolder = reports.filter(
          (report) => report.department === department && !folderOf.has(report.id),
        )
        return {
          id: `department:${department}`,
          name: DEPARTMENT_LABELS[department],
          kind: 'department' as const,
          department,
          reports: inFolder,
        }
      }).filter((folder) => folder.reports.length > 0),
    [reports, folderOf],
  )

  const libraryFolders = [...customFolders, ...departmentFolders]
  const openFolder = libraryFolders.find((folder) => folder.id === openFolderId) ?? null

  if (!initialized) return <ReportLibrarySkeleton />

  const folderTerm = folderSearch.trim().toLowerCase()
  const fileTerm = fileSearch.trim().toLowerCase()
  const shownFolders = folderTerm
    ? libraryFolders.filter((folder) => folderMatches(folder, folderTerm))
    : libraryFolders
  const files = openFolder ? filterFiles(openFolder.reports, fileTerm) : []
  const searchMissed = openFolder ? Boolean(fileTerm) : Boolean(folderTerm) && libraryFolders.length > 0

  let emptyTitle = 'Nothing filed yet'
  let emptyMessage = period
    ? `No report for ${formatReportPeriod(period)} has been approved yet.`
    : 'Approve a submission in Queue Reviewer and it files here under its department.'
  if (openFolder && searchMissed) {
    emptyTitle = 'No file matches your search'
    emptyMessage = 'Search by file name, reference, title, coordinator or period.'
  } else if (openFolder) {
    emptyTitle = 'This folder is empty'
    emptyMessage = 'Open All folders, then use the ⋮ on any report to move it in here.'
  } else if (searchMissed) {
    emptyTitle = 'No folder matches your search'
    emptyMessage = 'Search by folder name, college code such as CCS, or coordinator name.'
  }

  return (
    // -m-1 p-1: room for the search box's focus ring, which the scroll container would clip.
    <div className="-m-1 min-h-0 flex-1 space-y-4 overflow-y-auto p-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {openFolder ? (
          <button
            type="button"
            onClick={() => openFolderById(null)}
            className="flex min-w-0 items-center gap-2 rounded-lg px-1 py-0.5 text-left transition-colors hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-gray-400" />
            <span className="min-w-0">
              <span className="block text-[11px] tracking-wider text-gray-400 uppercase">
                All folders
              </span>
              <span className="block truncate text-[13px] font-semibold text-gray-900">
                {openFolder.name}{' '}
                <span className="font-normal text-gray-400 tabular-nums">
                  · {openFolder.reports.length} report
                  {openFolder.reports.length === 1 ? '' : 's'}
                </span>
              </span>
            </span>
          </button>
        ) : (
          <p className="text-[11px] tracking-wider text-gray-500 uppercase">
            Folders (
            {folderTerm
              ? `${shownFolders.length} of ${libraryFolders.length}`
              : libraryFolders.length}
            )
          </p>
        )}

        <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
          {/* Inside a folder it searches that folder's files; outside, the folders. */}
          {openFolder ? (
            <ReportSearchInput
              key={openFolder.id}
              value={fileSearch}
              onChange={setFileSearch}
              label={`Search files in ${openFolder.name}`}
              placeholder="Search files in this folder"
              className="w-full max-w-72"
            />
          ) : (
            <ReportSearchInput
              value={folderSearch}
              onChange={setFolderSearch}
              label="Search folders by name or coordinator"
              placeholder="Search folder or coordinator"
              className="w-full max-w-72"
            />
          )}

          <button
          type="button"
          onClick={() => setNaming({ mode: 'create' })}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-[13px] text-gray-700 transition-colors hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none"
        >
          <FolderPlus className="h-3.5 w-3.5" />
          New folder
          </button>
        </div>
      </div>

      {!openFolder && shownFolders.length > 0 && (
        <div className="grid grid-cols-3 gap-1 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-10">
          {shownFolders.map((folder) => (
            <ReportFolderTile
              key={folder.id}
              folder={folder}
              onOpen={(one) => openFolderById(one.id)}
              onRename={(one) => setNaming({ mode: 'rename', folder: one })}
              onDelete={onDeleteFolder}
            />
          ))}
        </div>
      )}

      {/* Files show inside a folder; the top level lists only folders. */}
      {(openFolder ? files.length === 0 : shownFolders.length === 0) ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl bg-white px-6 py-14 text-center ring-1 ring-gray-200">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
            <FolderOpen className="h-5 w-5" />
          </span>
          <p className="text-[13px] font-medium text-gray-700">{emptyTitle}</p>
          <p className="max-w-sm text-[12px] text-gray-500">{emptyMessage}</p>
        </div>
      ) : (
        openFolder && (
          <ReportFileList
            reports={files}
            folders={folders}
            folderOf={folderOf}
            onOpenDocument={onOpenDocument}
            onMove={onMove}
          />
        )
      )}

      {naming && (
        <FolderNameModal
          key={naming.mode === 'rename' ? naming.folder.id : 'create'}
          mode={naming.mode}
          initialName={naming.mode === 'rename' ? naming.folder.name : ''}
          saving={saving}
          onClose={() => setNaming(null)}
          onSubmit={(name) => {
            if (naming.mode === 'rename') onRenameFolder(naming.folder.id, name)
            else onCreateFolder(name)
            setNaming(null)
          }}
        />
      )}
    </div>
  )
}
