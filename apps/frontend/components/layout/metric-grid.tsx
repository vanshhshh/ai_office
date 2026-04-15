import { GlassStat } from '../ui/glass';

export function MetricGrid({
  metrics
}: {
  metrics: Array<{ label: string; value: string }>;
}): JSX.Element {
  return (
    <section className="panel-grid">
      {metrics.map((metric) => (
        <GlassStat key={metric.label} label={metric.label} value={metric.value} />
      ))}
    </section>
  );
}
