'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ApiClient } from '../../lib/api';
import type { OnboardingSession } from '../../lib/models';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';

const signupSchema = z.object({
  email: z.string().email(),
  workspaceName: z.string().min(2).max(80)
});

const workspaceSchema = z.object({
  workspaceName: z.string().min(2).max(80),
  tenantId: z.string().min(2).max(80)
});

const toolsSchema = z.object({
  toolkits: z.string().min(2)
});

const goalSchema = z.object({
  goalTitle: z.string().min(3).max(140),
  budgetCeiling: z.coerce.number().positive().max(10000000)
});

export function OnboardingWizard(): JSX.Element {
  const api = useMemo(() => new ApiClient(), []);
  const [session, setSession] = useState<OnboardingSession | null>(null);
  const [cycleSessionId, setCycleSessionId] = useState<string | null>(null);
  const [events, setEvents] = useState<string[]>([]);

  const signupForm = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      workspaceName: ''
    }
  });

  const workspaceForm = useForm<z.infer<typeof workspaceSchema>>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: {
      workspaceName: '',
      tenantId: ''
    }
  });

  const toolsForm = useForm<z.infer<typeof toolsSchema>>({
    resolver: zodResolver(toolsSchema),
    defaultValues: {
      toolkits: 'gmail,slack,notion'
    }
  });

  const goalForm = useForm<z.infer<typeof goalSchema>>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      goalTitle: 'Launch first autonomous outreach sprint',
      budgetCeiling: 5000
    }
  });

  async function runSignup(values: z.infer<typeof signupSchema>): Promise<void> {
    const next = await api.post<OnboardingSession>('/v1/onboarding/signup', values);
    setSession(next);
    workspaceForm.setValue('workspaceName', next.workspaceName);
    workspaceForm.setValue('tenantId', next.tenantId);
    toast.success('Signup complete');
  }

  async function runWorkspace(values: z.infer<typeof workspaceSchema>): Promise<void> {
    if (!session) {
      toast.error('Complete signup first');
      return;
    }

    const updated = await api.post<OnboardingSession>('/v1/onboarding/workspace', {
      onboardingSessionId: session.onboardingSessionId,
      workspaceName: values.workspaceName,
      tenantId: values.tenantId
    });

    setSession(updated);
    toast.success('Workspace configured');
  }

  async function runTools(values: z.infer<typeof toolsSchema>): Promise<void> {
    if (!session) {
      toast.error('Complete signup first');
      return;
    }

    const toolkits = values.toolkits
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    const response = await api.post<{
      onboardingSession: OnboardingSession;
    }>('/v1/onboarding/connect-tools', {
      onboardingSessionId: session.onboardingSessionId,
      toolkits
    });

    setSession(response.onboardingSession);
    toast.success('Toolkits connected');
  }

  async function runGoal(values: z.infer<typeof goalSchema>): Promise<void> {
    if (!session) {
      toast.error('Complete signup first');
      return;
    }

    const response = await api.post<{
      onboardingSession: OnboardingSession;
      goalId: string;
    }>('/v1/onboarding/first-goal', {
      onboardingSessionId: session.onboardingSessionId,
      goalTitle: values.goalTitle,
      budgetCeiling: values.budgetCeiling
    });

    setSession(response.onboardingSession);
    toast.success(`Goal created (${response.goalId})`);
  }

  async function runDemoCycle(): Promise<void> {
    if (!session) {
      toast.error('Complete signup first');
      return;
    }

    const response = await api.post<{
      cycleSessionId: string;
    }>('/v1/onboarding/demo-cycle', {
      onboardingSessionId: session.onboardingSessionId
    });

    setCycleSessionId(response.cycleSessionId);
    setEvents((prev) => [...prev, `cycle started: ${response.cycleSessionId}`]);
    await api.post('/v1/onboarding/demo-cycle/stream', {
      cycleSessionId: response.cycleSessionId
    });

    const eventPayload = await api.get<{
      items: Array<{ type: string; message: string }>;
    }>(`/v1/onboarding/demo-cycle/events?cycleSessionId=${encodeURIComponent(response.cycleSessionId)}`);

    setEvents((prev) => [
      ...prev,
      ...eventPayload.items.map((item) => `[${item.type}] ${item.message}`)
    ]);
    toast.success('Demo cycle completed');
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>1. Signup / Login</CardTitle>
          <CardDescription>Create onboarding identity and initial scope.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={signupForm.handleSubmit(runSignup)}>
            <div className="space-y-1">
              <Label htmlFor="signup-email">Email</Label>
              <Input id="signup-email" {...signupForm.register('email')} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="signup-workspace">Workspace Name</Label>
              <Input id="signup-workspace" {...signupForm.register('workspaceName')} />
            </div>
            <Button type="submit" disabled={signupForm.formState.isSubmitting}>Submit Step</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Configure Workspace</CardTitle>
          <CardDescription>Attach tenant/workspace scope defaults.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={workspaceForm.handleSubmit(runWorkspace)}>
            <div className="space-y-1">
              <Label htmlFor="workspace-name">Workspace Name</Label>
              <Input id="workspace-name" {...workspaceForm.register('workspaceName')} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="workspace-tenant">Tenant ID</Label>
              <Input id="workspace-tenant" {...workspaceForm.register('tenantId')} />
            </div>
            <Button type="submit" disabled={workspaceForm.formState.isSubmitting || !session}>Submit Step</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Connect 2-3 Apps</CardTitle>
          <CardDescription>Authorize toolkits for real external actions.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={toolsForm.handleSubmit(runTools)}>
            <div className="space-y-1">
              <Label htmlFor="toolkits">Toolkit Slugs (comma separated)</Label>
              <Input id="toolkits" {...toolsForm.register('toolkits')} />
            </div>
            <Button type="submit" disabled={toolsForm.formState.isSubmitting || !session}>Submit Step</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>4. Set First Goal + Budget</CardTitle>
          <CardDescription>Create objective and budget guardrail.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={goalForm.handleSubmit(runGoal)}>
            <div className="space-y-1">
              <Label htmlFor="goal-title">Goal</Label>
              <Input id="goal-title" {...goalForm.register('goalTitle')} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="goal-budget">Budget Ceiling</Label>
              <Input id="goal-budget" type="number" {...goalForm.register('budgetCeiling')} />
            </div>
            <Button type="submit" disabled={goalForm.formState.isSubmitting || !session}>Submit Step</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>5. Run Demo Cycle</CardTitle>
          <CardDescription>Start enterprise cycle and stream events.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => void runDemoCycle()} disabled={!session}>Run Demo Cycle</Button>
            <Select value={session?.status ?? 'account_created'} disabled>
              <option value="account_created">account_created</option>
              <option value="workspace_configured">workspace_configured</option>
              <option value="tools_connected">tools_connected</option>
              <option value="goal_configured">goal_configured</option>
              <option value="cycle_running">cycle_running</option>
              <option value="completed">completed</option>
            </Select>
          </div>
          <div className="rounded-lg border border-[hsl(var(--border))] bg-black/80 p-3 text-xs text-emerald-200">
            <p>Onboarding Session: {session?.onboardingSessionId ?? 'n/a'}</p>
            <p>Cycle Session: {cycleSessionId ?? 'n/a'}</p>
            <div className="mt-2 max-h-56 space-y-1 overflow-auto">
              {events.length ? events.map((event) => <p key={`${event}-${Math.random()}`}>{event}</p>) : <p>No cycle events yet.</p>}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
