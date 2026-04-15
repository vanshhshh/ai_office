import { namespaceKey, type TenantNamespace } from './tenant-scope';

function scopedMemoryKey(namespace: Partial<TenantNamespace>, key: string): string {
  return `${namespaceKey(namespace)}:${key}`;
}

export class SessionMemory {
  private readonly store = new Map<string, unknown>();

  put(key: string, value: unknown): void {
    this.store.set(key, value);
  }

  get<T>(key: string): T | undefined {
    return this.store.get(key) as T | undefined;
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  snapshot(): Record<string, unknown> {
    return Object.fromEntries(this.store.entries());
  }

  clear(): void {
    this.store.clear();
  }

  putScoped(namespace: Partial<TenantNamespace>, key: string, value: unknown): void {
    this.put(scopedMemoryKey(namespace, key), value);
  }

  getScoped<T>(namespace: Partial<TenantNamespace>, key: string): T | undefined {
    return this.get<T>(scopedMemoryKey(namespace, key));
  }

  deleteScoped(namespace: Partial<TenantNamespace>, key: string): boolean {
    return this.delete(scopedMemoryKey(namespace, key));
  }

  snapshotScoped(namespace: Partial<TenantNamespace>): Record<string, unknown> {
    const prefix = `${namespaceKey(namespace)}:`;
    const output: Record<string, unknown> = {};

    for (const [key, value] of this.store.entries()) {
      if (!key.startsWith(prefix)) {
        continue;
      }

      output[key.slice(prefix.length)] = value;
    }

    return output;
  }
}

export const sessionMemory = new SessionMemory();
