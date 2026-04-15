export interface LongTermMemoryRecord {
  id: string;
  embeddingRef?: string;
  metadata: Record<string, unknown>;
}

export const longTermMemory: LongTermMemoryRecord[] = [];
