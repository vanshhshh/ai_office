const records: string[] = [];

export function appendLongTermRecord(value: string): void {
  records.push(value);
}

export function listLongTermRecords(): string[] {
  return [...records];
}
