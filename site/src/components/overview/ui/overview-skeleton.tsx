import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { InlinePageHeaderSkeleton } from '../../portal/ui/page-chrome-skeleton'
import {
  LIVE_EVENT_ROW_SKELETONS,
  OVERVIEW_BAR_HEIGHT,
  OVERVIEW_DONUT_HEIGHT,
  OVERVIEW_GAUGE_HEIGHT,
  OVERVIEW_SEGMENT_HEIGHT,
} from '../../../constants/overview'

interface OverviewSkeletonProps {
  /** Known before the overview resolves, so the skeleton picks the right layout (2 gauges vs 3). */
  isCoordinator: boolean
  /** Director and coordinator dashboards open with the live-events card. */
  showLiveEvents: boolean
}

function LiveEventsCardSkeleton() {
  return (
    <Card size="sm" aria-hidden className="mb-4 min-w-0 shadow-sm">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-9 w-32" />
        </div>
        {Array.from({ length: LIVE_EVENT_ROW_SKELETONS }, (_, index) => (
          <div key={index} className="flex flex-col gap-2 lg:flex-row lg:gap-6">
            <div className="space-y-1.5 lg:w-[42%]">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-2 w-full" />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

interface ChartCardSkeletonProps {
  bodyHeight: string
  legendRows?: number
}

function ChartCardSkeleton({ bodyHeight, legendRows = 0 }: ChartCardSkeletonProps) {
  return (
    <Card size="sm" aria-hidden className="min-w-0 shadow-sm">
      <CardContent className="flex h-full flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-44 max-w-full" />
          </div>
          <div className="space-y-1.5 text-right">
            <Skeleton className="ml-auto h-5 w-12" />
            <Skeleton className="ml-auto h-3 w-16" />
          </div>
        </div>
        <Skeleton className={`w-full ${bodyHeight}`} />
        {legendRows > 0 && (
          <div className="space-y-1.5">
            {Array.from({ length: legendRows }, (_, index) => (
              <Skeleton key={index} className="h-3.5 w-full" />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const tile = (count: number) => Array.from({ length: count }, (_, index) => index)

export function OverviewSkeleton({ isCoordinator, showLiveEvents }: OverviewSkeletonProps) {
  return (
    <div aria-busy>
      <InlinePageHeaderSkeleton />

      {showLiveEvents && <LiveEventsCardSkeleton />}

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {!isCoordinator && (
          <ChartCardSkeleton bodyHeight={OVERVIEW_DONUT_HEIGHT} legendRows={2} />
        )}
        {tile(isCoordinator ? 3 : 2).map((index) => (
          <ChartCardSkeleton
            key={index}
            bodyHeight={OVERVIEW_SEGMENT_HEIGHT}
            legendRows={index === 0 ? 4 : 3}
          />
        ))}
      </div>

      <div
        className={`mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 ${
          isCoordinator ? '' : 'lg:grid-cols-3'
        }`}
      >
        {tile(isCoordinator ? 2 : 3).map((index) => (
          <ChartCardSkeleton key={index} bodyHeight={OVERVIEW_GAUGE_HEIGHT} />
        ))}
      </div>

      <ChartCardSkeleton bodyHeight={OVERVIEW_BAR_HEIGHT} />
    </div>
  )
}
