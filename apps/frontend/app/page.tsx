import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { ArrowRight, Building2, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { Button } from '../components/ui/button';
import { GlassPanel, GlassPanelStrong } from '../components/ui/glass';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Build Your Autonomous AI Office'
};

const featureBlocks = [
  {
    title: 'Autonomous AI Agents',
    description:
      'Browser-executing agents run real business actions, not simulations. They navigate tools, complete tasks, and return traceable outcomes.'
  },
  {
    title: 'Multi-Agent Coordination',
    description:
      'Executive orchestration coordinates specialist agents across departments so growth, product, operations, and governance stay aligned.'
  },
  {
    title: 'Budget & Governance',
    description:
      'Every execution path is checked against budget policy and governance guardrails before runtime actions are committed.'
  },
  {
    title: 'Enterprise Compliance',
    description:
      'Immutable audit trails, policy checkpoints, and risk scoring provide full accountability for every autonomous decision.'
  },
  {
    title: 'Marketplace Ecosystem',
    description:
      'Install production-ready agents and connectors from the marketplace and activate them per workspace with tenant-safe controls.'
  }
];

const architecture = [
  'Executive Orchestrator',
  'Departments',
  'AI Agents',
  'Real-world execution'
];

export default async function LandingPage(): Promise<JSX.Element> {
  const cookieStore = await cookies();
  const token = cookieStore.get('ao_auth_token')?.value;
  if (token) {
    redirect('/control-plane/dashboard');
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto w-full max-w-[1480px] px-4 pb-20 pt-6 md:px-8">
        <header className="glass-panel-strong sticky top-4 z-40 mb-10 flex items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[hsl(var(--primary))] text-white">
              <Building2 className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">AI Office OS</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Autonomous AI Enterprise Operating System</p>
            </div>
          </div>
          <nav className="hidden items-center gap-5 text-sm font-semibold text-slate-600 lg:flex">
            <a href="#features" className="transition-colors hover:text-slate-900">Features</a>
            <Link href="/marketplace" className="transition-colors hover:text-slate-900">Marketplace</Link>
            <a href="#docs" className="transition-colors hover:text-slate-900">Docs</a>
            <Link href="/auth?mode=login" className="transition-colors hover:text-slate-900">Login</Link>
            <Button asChild size="sm">
              <Link href="/auth?mode=signup">Get Started</Link>
            </Button>
          </nav>
        </header>

        <section className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <GlassPanelStrong className="p-7 md:p-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-white/75 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-[hsl(var(--muted-foreground))]">
              <Sparkles className="size-3.5 text-[hsl(var(--primary))]" />
              Enterprise Autonomous Platform
            </p>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-900 md:text-6xl">
              Build Your Autonomous AI Office
            </h1>
            <p className="mt-4 max-w-3xl text-base text-slate-600 md:text-lg">
              Deploy coordinated AI agents that run real tasks across your business, from growth and operations to development and governance.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/auth?mode=signup">
                  Start Building Your AI Office <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/marketplace">Explore AI Agent Marketplace</Link>
              </Button>
            </div>
          </GlassPanelStrong>

          <GlassPanel className="p-7 md:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
              Autonomous Flow
            </p>
            <div className="mt-4 space-y-3">
              {architecture.map((step, index) => (
                <div key={step} className="space-y-2">
                  <div className="rounded-xl border border-[hsl(var(--border))] bg-white/70 px-4 py-3 text-sm font-semibold text-slate-800">
                    {step}
                  </div>
                  {index < architecture.length - 1 ? (
                    <div className="flex justify-center text-[hsl(var(--muted-foreground))]">↓</div>
                  ) : null}
                </div>
              ))}
            </div>
          </GlassPanel>
        </section>

        <section id="features" className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {featureBlocks.map((block) => (
            <GlassPanel key={block.title} className="p-6">
              <h2 className="text-lg font-semibold text-slate-900">{block.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{block.description}</p>
            </GlassPanel>
          ))}
        </section>

        <section id="docs" className="mt-10 grid gap-4 md:grid-cols-3">
          <GlassPanel className="p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="size-4 text-[hsl(var(--primary))]" /> Security-first execution
            </div>
            <p className="mt-2 text-sm text-slate-600">Tenant-isolated workspaces with policy-aware autonomous execution.</p>
          </GlassPanel>
          <GlassPanel className="p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Wallet className="size-4 text-[hsl(var(--primary))]" /> Budget controlled runtime
            </div>
            <p className="mt-2 text-sm text-slate-600">Execution is budget-governed before browser jobs can run.</p>
          </GlassPanel>
          <GlassPanel className="p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Building2 className="size-4 text-[hsl(var(--primary))]" /> Enterprise operating model
            </div>
            <p className="mt-2 text-sm text-slate-600">Command center UX across goals, agents, billing, and compliance.</p>
          </GlassPanel>
        </section>
      </div>
    </main>
  );
}
