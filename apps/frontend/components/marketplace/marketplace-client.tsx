'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Blocks,
  Bot,
  BriefcaseBusiness,
  Building2,
  Cog,
  Palette,
  Rocket,
  ShieldCheck,
  Sparkles,
  WandSparkles
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { GlassPanel, GlassPanelStrong } from '../ui/glass';

interface MarketplaceAgent {
  id: string;
  name: string;
  department: string;
  description: string;
  autonomyLevel: number;
  capabilities: string[];
  executionType: 'API' | 'Browser' | 'Hybrid';
}

interface SessionPayload {
  authenticated: boolean;
  selectedAgentIds?: string[];
}

const DEPARTMENT_ORDER = [
  'Executive Intelligence',
  'Revenue & Sales',
  'Marketing & Growth',
  'Product & Development',
  'Creative & Brand',
  'AI Engineering',
  'Operations & Finance',
  'Industry Adaptation',
  'Governance & Risk',
  'Infrastructure Core',
  'Intelligence & Evolution',
  'Autonomy Control'
];

function loadStoredSelection(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  const raw = window.localStorage.getItem('ao_marketplace_selection');
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((item) => String(item));
  } catch {
    return [];
  }
}

function departmentIcon(department: string): JSX.Element {
  switch (department) {
    case 'Executive Intelligence':
      return <Building2 className="size-4" />;
    case 'Revenue & Sales':
      return <BriefcaseBusiness className="size-4" />;
    case 'Marketing & Growth':
      return <Rocket className="size-4" />;
    case 'Product & Development':
      return <Blocks className="size-4" />;
    case 'Creative & Brand':
      return <Palette className="size-4" />;
    case 'AI Engineering':
      return <Bot className="size-4" />;
    case 'Operations & Finance':
      return <Cog className="size-4" />;
    case 'Governance & Risk':
      return <ShieldCheck className="size-4" />;
    case 'Intelligence & Evolution':
      return <Sparkles className="size-4" />;
    default:
      return <WandSparkles className="size-4" />;
  }
}

export function MarketplaceClient(): JSX.Element {
  const router = useRouter();
  const [agents, setAgents] = useState<MarketplaceAgent[]>([]);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [selectedAgents, setSelectedAgents] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load(): Promise<void> {
      try {
        const [marketplaceRes, sessionRes] = await Promise.all([
          fetch('/api/v1/marketplace/agents', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/v1/auth/session', { credentials: 'include', cache: 'no-store' })
        ]);

        const marketplaceJson = (await marketplaceRes.json()) as {
          items: MarketplaceAgent[];
        };
        let sessionJson: SessionPayload = {
          authenticated: false
        };
        if (sessionRes.ok) {
          sessionJson = (await sessionRes.json()) as SessionPayload;
        }

        if (!active) {
          return;
        }

        setAgents(marketplaceJson.items ?? []);
        setIsAuthenticated(Boolean(sessionJson.authenticated));
        const sessionSelection = sessionJson.selectedAgentIds ?? [];
        const storedSelection = loadStoredSelection();
        setSelectedAgents(sessionSelection.length > 0 ? sessionSelection : storedSelection);
      } catch (loadError) {
        if (!active) {
          return;
        }
        setError(loadError instanceof Error ? loadError.message : 'Failed to load marketplace');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  const departments = useMemo(() => {
    const dynamic = Array.from(new Set(agents.map((agent) => agent.department)));
    return DEPARTMENT_ORDER.filter((department) => dynamic.includes(department));
  }, [agents]);

  const groupedAgents = useMemo(() => {
    const filtered =
      selectedDepartments.length === 0
        ? agents
        : agents.filter((agent) => selectedDepartments.includes(agent.department));
    return departments
      .map((department) => ({
        department,
        items: filtered.filter((agent) => agent.department === department)
      }))
      .filter((group) => group.items.length > 0);
  }, [agents, departments, selectedDepartments]);

  const selectedAgentItems = useMemo(
    () => selectedAgents.map((id) => agents.find((agent) => agent.id === id)).filter(Boolean) as MarketplaceAgent[],
    [agents, selectedAgents]
  );

  function toggleDepartment(department: string): void {
    setSelectedDepartments((current) =>
      current.includes(department)
        ? current.filter((item) => item !== department)
        : [...current, department]
    );
  }

  function toggleAgent(agentId: string): void {
    setSelectedAgents((current) =>
      current.includes(agentId)
        ? current.filter((item) => item !== agentId)
        : [...current, agentId]
    );
  }

  async function persistSelection(): Promise<void> {
    if (selectedAgents.length === 0) {
      toast.error('Select at least one agent');
      return;
    }

    setSaving(true);
    try {
      if (isAuthenticated) {
        const response = await fetch('/api/v1/marketplace/selection', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'content-type': 'application/json'
          },
          body: JSON.stringify({
            selectedAgentIds: selectedAgents
          })
        });
        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as { message?: string };
          throw new Error(payload.message ?? 'Could not persist selection');
        }

        toast.success('Agents added to workspace');
        router.push('/control-plane/dashboard');
        return;
      }

      window.localStorage.setItem('ao_marketplace_selection', JSON.stringify(selectedAgents));
      router.push('/auth?mode=signup');
    } catch (persistError) {
      toast.error(persistError instanceof Error ? persistError.message : 'Could not persist selection');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-[hsl(var(--muted-foreground))]">Loading marketplace...</p>;
  }

  if (error) {
    return <p className="text-sm text-[hsl(var(--destructive))]">{error}</p>;
  }

  return (
    <div className="space-y-4">
      <GlassPanelStrong className="p-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">AI Agent Marketplace</h1>
        <p className="mt-2 text-sm text-slate-600">
          Browse enterprise agents by department, review autonomy profiles, and add selected agents to your workspace.
        </p>
      </GlassPanelStrong>

      <div className="grid gap-4 xl:grid-cols-[240px_1fr_320px]">
        <GlassPanel className="h-fit p-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
            Departments
          </h2>
          <div className="mt-3 space-y-2">
            {departments.map((department) => {
              const active = selectedDepartments.includes(department);
              return (
                <button
                  key={department}
                  type="button"
                  onClick={() => toggleDepartment(department)}
                  className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors ${
                    active
                      ? 'border-[hsl(var(--primary))/0.2] bg-[hsl(var(--primary))/0.12] text-[hsl(var(--primary))]'
                      : 'border-[hsl(var(--border))] bg-white/55 text-slate-600 hover:bg-white'
                  }`}
                >
                  {departmentIcon(department)}
                  <span className="truncate">{department}</span>
                </button>
              );
            })}
          </div>
        </GlassPanel>

        <div className="space-y-4">
          {groupedAgents.map((group) => (
            <GlassPanel key={group.department} className="p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                {departmentIcon(group.department)}
                {group.department}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {group.items.map((agent) => {
                  const selected = selectedAgents.includes(agent.id);
                  return (
                    <article
                      key={agent.id}
                      className={`rounded-[14px] border p-4 transition-all ${
                        selected
                          ? 'border-[hsl(var(--primary))/0.22] bg-[hsl(var(--primary))/0.08]'
                          : 'border-[hsl(var(--border))] bg-white/62'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">{agent.name}</h3>
                          <p className="mt-1 text-xs text-slate-600">{agent.description}</p>
                        </div>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[hsl(var(--border))] bg-white/85 text-[hsl(var(--primary))]">
                          <Bot className="size-4" />
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Badge variant="outline">Autonomy {agent.autonomyLevel}</Badge>
                        <Badge variant="secondary">{agent.executionType}</Badge>
                      </div>
                      <p className="mt-3 text-xs text-slate-500">
                        {agent.capabilities.join(', ')}
                      </p>
                      <Button
                        type="button"
                        variant={selected ? 'default' : 'outline'}
                        onClick={() => toggleAgent(agent.id)}
                        className="mt-3 w-full"
                      >
                        {selected ? 'Added' : 'Add To Workspace'}
                      </Button>
                    </article>
                  );
                })}
              </div>
            </GlassPanel>
          ))}
        </div>

        <GlassPanelStrong className="h-fit p-5">
          <h2 className="text-sm font-semibold text-slate-900">Selected Agents</h2>
          <p className="mt-1 text-xs text-slate-600">{selectedAgentItems.length} selected</p>
          <div className="mt-3 max-h-[420px] space-y-2 overflow-auto pr-1">
            {selectedAgentItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[hsl(var(--border))] bg-white/40 p-3 text-xs text-slate-500">
                Select agents from the marketplace grid.
              </p>
            ) : (
              selectedAgentItems.map((agent) => (
                <div key={agent.id} className="rounded-xl border border-[hsl(var(--border))] bg-white/65 p-3">
                  <p className="text-sm font-semibold text-slate-900">{agent.name}</p>
                  <p className="text-xs text-slate-600">{agent.department}</p>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 space-y-2">
            {!isAuthenticated ? (
              <Button type="button" variant="outline" className="w-full" onClick={() => router.push('/auth?mode=login')}>
                Login
              </Button>
            ) : null}
            <Button type="button" className="w-full" onClick={() => void persistSelection()} disabled={saving}>
              {saving ? 'Saving...' : isAuthenticated ? 'Add To Workspace' : 'Get Started'}
            </Button>
          </div>
        </GlassPanelStrong>
      </div>
    </div>
  );
}
