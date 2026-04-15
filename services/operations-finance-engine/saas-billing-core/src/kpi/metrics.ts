export interface KpiMetric {
  name: string;
  value: number;
  timestamp: string;
}

export const metrics: KpiMetric[] = [];
