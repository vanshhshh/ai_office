import type { AutonomyLevel } from './autonomy-levels';

export interface TenantScope {
  tenantId: string;
  workspaceId: string;
}

export interface AgentProfile {
  id: string;
  domain: string;
  autonomyLevel: AutonomyLevel;
  capabilities: string[];
  maxCostPerRun: number;
  enabled: boolean;
  tenantId?: string;
  workspaceId?: string;
}

export interface ScopedAgentProfile extends AgentProfile {
  tenantId: string;
  workspaceId: string;
}

const DEFAULT_SCOPE: TenantScope = {
  tenantId: 'public',
  workspaceId: 'default'
};

export function normalizeScope(scope?: Partial<TenantScope>): TenantScope {
  return {
    tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
    workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId
  };
}

function withScope(profile: AgentProfile): ScopedAgentProfile {
  const scope = normalizeScope(profile);
  return {
    ...profile,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId
  };
}

function profileKey(input: { id: string; tenantId?: string; workspaceId?: string }): string {
  const scope = normalizeScope(input);
  return `${scope.tenantId}:${scope.workspaceId}:${input.id}`;
}

export class AgentRegistry {
  private readonly profiles = new Map<string, ScopedAgentProfile>();

  register(profile: AgentProfile): ScopedAgentProfile {
    const scoped = withScope(profile);
    this.profiles.set(profileKey(scoped), scoped);
    return scoped;
  }

  get(agentId: string, scope?: Partial<TenantScope>): ScopedAgentProfile | undefined {
    return this.profiles.get(profileKey({ id: agentId, ...scope }));
  }

  list(scope?: Partial<TenantScope>): ScopedAgentProfile[] {
    if (!scope?.tenantId && !scope?.workspaceId) {
      return Array.from(this.profiles.values());
    }

    const normalized = normalizeScope(scope);
    return Array.from(this.profiles.values()).filter(
      (profile) =>
        profile.tenantId === normalized.tenantId &&
        profile.workspaceId === normalized.workspaceId
    );
  }

  listByTenant(tenantId: string): ScopedAgentProfile[] {
    return Array.from(this.profiles.values()).filter((profile) => profile.tenantId === tenantId);
  }

  findByCapability(capability: string, scope?: Partial<TenantScope>): ScopedAgentProfile[] {
    return this.list(scope).filter((profile) => profile.capabilities.includes(capability));
  }

  setEnabled(agentId: string, enabled: boolean, scope?: Partial<TenantScope>): ScopedAgentProfile | undefined {
    const existing = this.get(agentId, scope);
    if (!existing) {
      return undefined;
    }

    const updated: ScopedAgentProfile = { ...existing, enabled };
    this.profiles.set(profileKey(updated), updated);
    return updated;
  }
}

export const agentRegistry = new AgentRegistry();
