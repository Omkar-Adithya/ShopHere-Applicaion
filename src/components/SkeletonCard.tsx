export function SkeletonCard() {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse">
      <div className="aspect-[4/3] w-full bg-slate-200" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-2/3 rounded bg-slate-200" />
        <div className="h-5 w-4/5 rounded bg-slate-200" />
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="h-5 w-16 rounded bg-slate-200" />
          <div className="h-9 w-20 rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
