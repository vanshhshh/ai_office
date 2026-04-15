'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, Building2, LogIn } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

interface AuthClientProps {
  initialMode: 'signup' | 'login';
}

function getMarketplaceSelection(): string[] {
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

export function AuthClient({ initialMode }: AuthClientProps): JSX.Element {
  const router = useRouter();
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');

  async function submit(): Promise<void> {
    if (!email.trim() || !password.trim()) {
      toast.error('Email and password are required');
      return;
    }

    if (mode === 'signup' && workspaceName.trim().length < 2) {
      toast.error('Workspace name must be at least 2 characters');
      return;
    }

    setLoading(true);
    try {
      const selectedAgentIds = getMarketplaceSelection();
      const endpoint = mode === 'signup' ? '/api/v1/auth/signup' : '/api/v1/auth/login';
      const body =
        mode === 'signup'
          ? {
              email,
              password,
              workspaceName,
              tenantName: `${workspaceName} Tenant`,
              selectedAgentIds
            }
          : {
              email,
              password,
              selectedAgentIds
            };

      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const payload = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) {
        throw new Error(payload.message ?? `${mode} failed`);
      }

      window.localStorage.removeItem('ao_marketplace_selection');
      toast.success(mode === 'signup' ? 'Workspace created' : 'Login successful');
      router.push('/control-plane/dashboard');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid w-full max-w-[980px] gap-5 lg:grid-cols-[1fr_1.05fr]">
      <div className="glass-panel hidden p-8 lg:block">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">AI Office OS</p>
        <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">
          {mode === 'signup' ? 'Start Your Autonomous AI Office' : 'Welcome Back to Your AI Office'}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {mode === 'signup'
            ? 'Create your tenant workspace and activate governed AI agents for growth, operations, and execution.'
            : 'Sign in to continue managing agents, goals, budgets, audits, and live executions.'}
        </p>
        <div className="mt-8 space-y-3 text-sm text-slate-700">
          <div className="glass-chip">Multi-tenant isolation</div>
          <div className="glass-chip">Budget-governed execution</div>
          <div className="glass-chip">Immutable audit visibility</div>
        </div>
      </div>

      <Card className="mx-auto w-full max-w-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[hsl(var(--primary))] text-white">
                {mode === 'signup' ? <Building2 className="size-4" /> : <LogIn className="size-4" />}
              </div>
              <div>
                <CardTitle>{mode === 'signup' ? 'Get Started' : 'Login'}</CardTitle>
                <CardDescription>
                  {mode === 'signup'
                    ? 'Create your account and workspace'
                    : 'Sign in to your existing workspace'}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant={mode === 'signup' ? 'default' : 'outline'} onClick={() => setMode('signup')}>
              Get Started
            </Button>
            <Button type="button" variant={mode === 'login' ? 'default' : 'outline'} onClick={() => setMode('login')}>
              Login
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="auth-email">Email</Label>
            <Input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="auth-password">Password</Label>
            <Input
              id="auth-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {mode === 'signup' ? (
            <div className="space-y-1.5">
              <Label htmlFor="auth-workspace">Workspace Name</Label>
              <Input
                id="auth-workspace"
                placeholder="Acme Growth Team"
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
              />
            </div>
          ) : null}

          <Button type="button" className="w-full" onClick={() => void submit()} disabled={loading}>
            {loading ? 'Processing...' : mode === 'signup' ? 'Get Started' : 'Login'}
          </Button>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => router.push('/marketplace')}>
              Explore Marketplace
            </Button>
            <Button type="button" variant="ghost" className="flex-1" onClick={() => router.push('/')}>
              <ArrowLeft className="mr-2 size-4" /> Back
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
