import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ANNUAL_MONTH_ROWS, ANNUAL_TOTAL_SKELETONS } from '../../constants/annual-report'
import { STATISTICS_CHART_HEIGHT } from '../../constants/department-statistics'

const rows = (count: number) => Array.from({ length: count }, (_, index) => index)

export function AnnualReportSkeleton() {
  return (
    <div aria-busy>
      <div className="mb-4 space-y-2">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-96 max-w-full" />
        <Skeleton className="h-3 w-80 max-w-full" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-32" />
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows(ANNUAL_TOTAL_SKELETONS).map((index) => (
          <Card key={index} aria-hidden size="sm" className="shadow-sm">
            <CardContent className="flex items-start gap-3">
              <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-7 w-20" />
                <Skeleton className="h-3 w-40" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Skeleton className={`w-full lg:col-span-3 ${STATISTICS_CHART_HEIGHT}`} />
        <Skeleton className={`w-full lg:col-span-2 ${STATISTICS_CHART_HEIGHT}`} />
      </div>

      <Card aria-hidden size="sm" className="shadow-sm">
        <CardContent className="space-y-2">
          <Skeleton className="h-4 w-36" />
          {rows(ANNUAL_MONTH_ROWS).map((index) => (
            <Skeleton key={index} className="h-6 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
