/**
 * Placeholder for a home block that has not mounted yet (LazySection fallback). Decorative: the
 * block itself announces nothing until it arrives. `tone="dark"` is for blocks on a dark ground.
 */
export function HomeBlockSkeleton({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const bar = tone === 'dark' ? 'bg-papel/15' : 'bg-tierra/10';
  return (
    <div aria-hidden="true" className="mx-auto max-w-6xl space-y-5 px-6 py-16">
      <div className={`h-3 w-28 rounded-full motion-safe:animate-pulse ${bar}`} />
      <div className={`h-10 w-2/3 max-w-md rounded-md motion-safe:animate-pulse ${bar}`} />
      <div className="grid gap-6 pt-4 md:grid-cols-2">
        <div className={`h-56 rounded-t-[100px] motion-safe:animate-pulse ${bar}`} />
        <div className="space-y-3">
          <div className={`h-4 w-full rounded motion-safe:animate-pulse ${bar}`} />
          <div className={`h-4 w-11/12 rounded motion-safe:animate-pulse ${bar}`} />
          <div className={`h-4 w-2/3 rounded motion-safe:animate-pulse ${bar}`} />
        </div>
      </div>
    </div>
  );
}
