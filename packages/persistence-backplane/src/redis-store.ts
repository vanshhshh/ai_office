import { scopeKey, type TenantScope } from './types';

export interface RedisClientAdapter {
  set(key: string, value: string): Promise<void>;
  get(key: string): Promise<string | null>;
  del(key: string): Promise<number>;
  expire?(key: string, ttlSeconds: number): Promise<number>;
}

function namespacedKey(scope: TenantScope, key: string): string {
  return `tenant:${scopeKey(scope)}:${key}`;
}

export class TenantRedisSessionStore {
  constructor(private readonly client: RedisClientAdapter) {}

  async setSession(
    scope: TenantScope,
    key: string,
    value: unknown,
    ttlSeconds?: number
  ): Promise<void> {
    const sessionKey = namespacedKey(scope, key);
    await this.client.set(sessionKey, JSON.stringify(value));
    if (ttlSeconds && this.client.expire) {
      await this.client.expire(sessionKey, ttlSeconds);
    }
  }

  async getSession<T>(scope: TenantScope, key: string): Promise<T | undefined> {
    const raw = await this.client.get(namespacedKey(scope, key));
    if (!raw) {
      return undefined;
    }

    return JSON.parse(raw) as T;
  }

  async deleteSession(scope: TenantScope, key: string): Promise<boolean> {
    const removed = await this.client.del(namespacedKey(scope, key));
    return removed > 0;
  }
}

export function buildRedisSessionKey(scope: TenantScope, key: string): string {
  return namespacedKey(scope, key);
}
