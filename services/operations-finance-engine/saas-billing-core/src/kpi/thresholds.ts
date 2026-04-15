export interface Threshold {
  metric: string;
  target: number;
  comparator: 'gte' | 'lte';
}

export const thresholds: Threshold[] = [];
