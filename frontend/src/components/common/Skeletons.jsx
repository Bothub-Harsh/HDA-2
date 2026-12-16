export function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-line overflow-hidden">
      <div className="aspect-[4/3] skeleton-shimmer" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-20 rounded skeleton-shimmer" />
        <div className="h-5 w-4/5 rounded skeleton-shimmer" />
        <div className="h-4 w-3/5 rounded skeleton-shimmer" />
        <div className="pt-2 flex items-center justify-between">
          <div className="h-5 w-24 rounded skeleton-shimmer" />
          <div className="h-9 w-24 rounded-lg skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <ProductCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
      <div className="space-y-4">
        <div className="aspect-square rounded-2xl skeleton-shimmer" />
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-xl skeleton-shimmer" />
          ))}
        </div>
      </div>
      <div className="space-y-5 py-4">
        <div className="h-4 w-32 rounded skeleton-shimmer" />
        <div className="h-10 w-4/5 rounded skeleton-shimmer" />
        <div className="h-7 w-40 rounded skeleton-shimmer" />
        <div className="h-24 w-full rounded skeleton-shimmer" />
        <div className="h-12 w-full rounded-xl skeleton-shimmer" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-white border border-line skeleton-shimmer" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-80 rounded-2xl bg-white border border-line skeleton-shimmer" />
        <div className="h-80 rounded-2xl bg-white border border-line skeleton-shimmer" />
      </div>
    </div>
  );
}
