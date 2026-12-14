export function ProductCardSkeleton() {
  return (
    <div className="card animate-pulse overflow-hidden p-4">
      <div className="mb-4 h-48 w-full rounded-xl bg-orange-50" />
      <div className="mb-2 h-3 w-1/3 rounded bg-gray-200" />
      <div className="mb-2 h-4 w-5/6 rounded bg-gray-200" />
      <div className="mb-4 h-3 w-2/3 rounded bg-gray-100" />
      <div className="flex items-center justify-between">
        <div className="h-6 w-20 rounded bg-gray-200" />
        <div className="h-9 w-24 rounded-xl bg-orange-100" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 w-full animate-pulse rounded-xl bg-gray-100" />
      ))}
    </div>
  );
}
