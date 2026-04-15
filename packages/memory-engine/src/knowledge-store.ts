import { namespaceKey, type TenantNamespace } from './tenant-scope';

export interface KnowledgeEntry {
  key: string;
  content: string;
  tags: string[];
  updatedAt: string;
  tenantId?: string;
  workspaceId?: string;
}

function scopedEntryKey(namespace: Partial<TenantNamespace>, key: string): string {
  return `${namespaceKey(namespace)}:${key}`;
}

function stripScopedKey(input: string): string {
  const parts = input.split(':');
  if (parts.length < 3) {
    return input;
  }

  return parts.slice(2).join(':');
}

export class KnowledgeStore {
  private readonly entries = new Map<string, KnowledgeEntry>();

  upsert(key: string, content: string, tags: string[] = []): KnowledgeEntry {
    const entry: KnowledgeEntry = {
      key,
      content,
      tags,
      updatedAt: new Date().toISOString()
    };

    this.entries.set(key, entry);
    return entry;
  }

  get(key: string): KnowledgeEntry | undefined {
    return this.entries.get(key);
  }

  searchByTerm(term: string): KnowledgeEntry[] {
    const normalized = term.trim().toLowerCase();
    return Array.from(this.entries.values()).filter((entry) => {
      if (entry.content.toLowerCase().includes(normalized)) {
        return true;
      }

      return entry.tags.some((tag) => tag.toLowerCase().includes(normalized));
    });
  }

  list(): KnowledgeEntry[] {
    return Array.from(this.entries.values());
  }

  upsertScoped(
    namespace: Partial<TenantNamespace>,
    key: string,
    content: string,
    tags: string[] = []
  ): KnowledgeEntry {
    const scopedKey = scopedEntryKey(namespace, key);
    const entry = this.upsert(scopedKey, content, tags);
    return {
      ...entry,
      key,
      tenantId: namespace.tenantId ?? 'public',
      workspaceId: namespace.workspaceId ?? 'default'
    };
  }

  getScoped(namespace: Partial<TenantNamespace>, key: string): KnowledgeEntry | undefined {
    const scoped = this.get(scopedEntryKey(namespace, key));
    if (!scoped) {
      return undefined;
    }

    return {
      ...scoped,
      key
    };
  }

  searchByTermScoped(namespace: Partial<TenantNamespace>, term: string): KnowledgeEntry[] {
    const prefix = `${namespaceKey(namespace)}:`;
    const normalized = term.trim().toLowerCase();
    return Array.from(this.entries.values())
      .filter((entry) => entry.key.startsWith(prefix))
      .filter((entry) => {
        if (entry.content.toLowerCase().includes(normalized)) {
          return true;
        }

        return entry.tags.some((tag) => tag.toLowerCase().includes(normalized));
      })
      .map((entry) => ({
        ...entry,
        key: stripScopedKey(entry.key)
      }));
  }

  listScoped(namespace: Partial<TenantNamespace>): KnowledgeEntry[] {
    const prefix = `${namespaceKey(namespace)}:`;
    return Array.from(this.entries.values())
      .filter((entry) => entry.key.startsWith(prefix))
      .map((entry) => ({
        ...entry,
        key: stripScopedKey(entry.key)
      }));
  }
}

export const knowledgeStore = new KnowledgeStore();
