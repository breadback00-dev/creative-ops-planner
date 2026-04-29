function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`bg-surface-3 rounded-lg animate-pulse ${className ?? ''}`} />;
}

export function PlanSkeleton() {
  return (
    <div className="space-y-4">
      <SkeletonBlock className="h-4 w-2/3" />
      <SkeletonBlock className="h-3 w-full" />
      <SkeletonBlock className="h-3 w-5/6" />
      <div className="mt-6 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-surface-1 border border-surface-3 rounded-xl p-5 space-y-3">
            <SkeletonBlock className="h-4 w-1/3" />
            <SkeletonBlock className="h-3 w-full" />
            <div className="space-y-2 mt-3">
              {[1, 2, 3].map((j) => (
                <SkeletonBlock key={j} className="h-10 w-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
