import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-16 pt-6 sm:px-6" aria-busy="true" aria-label="Loading room">
      <Skeleton className="h-5 w-24" />
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-72 rounded-[var(--radius-placard)]" />
          <Skeleton className="h-40 rounded-[var(--radius-placard)]" />
        </div>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-56 rounded-[var(--radius-placard)]" />
          <Skeleton className="h-48 rounded-[var(--radius-placard)]" />
        </div>
      </div>
    </div>
  );
}
