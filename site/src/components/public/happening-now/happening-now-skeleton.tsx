import { Skeleton } from '../../ui/skeleton'

/** Same footprint as the main card and the upcoming tiles, so nothing jumps when events arrive. */
export function HappeningNowSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading today's events" className="space-y-14">
      <Skeleton className="h-[26rem] rounded-3xl bg-white/70 shadow-sm sm:h-[30rem] lg:h-[34rem]" />
      <div className="space-y-5">
        <Skeleton className="h-8 w-72 max-w-full bg-white/70" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="aspect-[3/4] rounded-2xl bg-white/70" />
          ))}
        </div>
      </div>
    </div>
  )
}
