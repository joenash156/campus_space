import Link from "next/link";
import { Building2Icon, ClockIcon } from "./ui/icons";

export function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3 focus-visible:outline-none">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs transition-colors group-hover:bg-blue-700">
            <Building2Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-slate-900">
                CampusSpace
              </span>
              <span className="hidden rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 sm:inline-flex">
                Live Campus Finder
              </span>
            </div>
            <p className="truncate text-xs text-slate-500">
              Find your space. Focus on what matters.
            </p>
          </div>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-3">
          <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 md:flex">
            <ClockIcon className="h-3.5 w-3.5 text-slate-500" />
            <span>Reports stay fresh for 15 min</span>
          </div>
          <Link
            href="/"
            className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            Dashboard
          </Link>
        </nav>
      </div>
    </header>
  );
}
