export default function ChapterLoadingSkeleton() {
  return (
    <div className="mx-auto max-w-[1720px] animate-pulse px-3 py-4 lg:px-5">
      <div className="mb-3 hidden h-9 rounded-lg bg-slate-900/70 lg:block" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="hidden h-[75vh] rounded-xl bg-slate-900/60 lg:col-span-2 lg:block" />
        <div className="space-y-4 lg:col-span-5">
          <div className="h-32 rounded-xl bg-slate-900/70" />
          <div className="h-14 rounded-xl bg-slate-900/60" />
          <div className="h-96 rounded-xl bg-slate-900/60" />
        </div>
        <div className="h-[75vh] rounded-xl bg-slate-900/70 lg:col-span-5" />
      </div>
    </div>
  );
}
