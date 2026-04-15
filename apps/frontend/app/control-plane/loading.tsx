import { Skeleton } from '../../components/ui/skeleton';

export default function ControlPlaneLoading(): JSX.Element {
  return (
    <div className="space-y-4 py-4">
      <Skeleton className="h-10 w-72" />
      <div className="panel-grid">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-32 w-full" />
        ))}
      </div>
    </div>
  );
}