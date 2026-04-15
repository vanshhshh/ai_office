import { Skeleton } from '../components/ui/skeleton';

export default function GlobalLoading(): JSX.Element {
  return (
    <main className="control-shell space-y-4 py-6">
      <Skeleton className="h-10 w-64" />
      <div className="panel-grid">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-36 w-full" />
        ))}
      </div>
    </main>
  );
}