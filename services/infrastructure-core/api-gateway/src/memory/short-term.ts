export interface ShortTermMemoryItem {
  key: string;
  value: unknown;
  expiresAt: number;
}

export const shortTermMemory: ShortTermMemoryItem[] = [];
