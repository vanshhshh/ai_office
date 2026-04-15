import { ControlPlaneSidebar } from '../../components/layout/control-plane-sidebar';
import { ControlPlaneTopNav } from '../../components/layout/control-plane-topnav';
import { getTenantScope } from '../../lib/tenant-scope';
import { loadWorkspaceStatus } from '../../lib/backend/api-core';
import { Bell } from 'lucide-react';

export default async function ControlPlaneLayout({
  children,
  modal
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const status = await loadWorkspaceStatus(scope);

  return (
    <div className="min-h-screen bg-[hsl(var(--background))]">
      <div className="flex min-h-screen">
        <ControlPlaneSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 px-4 py-3 md:px-6">
            <div className="glass-panel-strong reveal-up flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="rounded-full border border-[hsl(var(--border))/0.95] bg-white/78 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-[0_6px_14px_rgba(15,23,42,0.06)]">
                  Tenant <span className="text-slate-900">{status.tenantName}</span>
                </div>
                <select className="glass-input h-9 rounded-full px-3 text-xs font-semibold text-slate-700 shadow-[0_6px_14px_rgba(15,23,42,0.05)]">
                  <option value={status.workspaceId}>{status.workspaceName}</option>
                </select>
                <div className="glass-chip">
                  Plan <strong className="ml-1 text-slate-900">{status.planTier}</strong>
                </div>
                <div className="glass-chip">
                  Mode <strong className="ml-1 text-slate-900">{status.autonomyMode}</strong>
                </div>
                <div className="glass-chip">
                  Budget{' '}
                  <strong
                    className={
                      status.budgetState === 'critical'
                        ? 'ml-1 text-rose-600'
                        : status.budgetState === 'warning'
                          ? 'ml-1 text-amber-600'
                          : 'ml-1 text-emerald-600'
                    }
                  >
                    {status.budgetState}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[hsl(var(--border))/0.95] bg-white/80 text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white"
                aria-label="Notifications"
              >
                <Bell className="size-4" />
              </button>
            </div>
            <div className="mt-3 lg:hidden">
              <ControlPlaneTopNav />
            </div>
          </header>
          <main className="control-shell w-full max-w-none flex-1 space-y-4 pb-8 pt-4">
            {children}
          </main>
        </div>
      </div>
      {modal}
    </div>
  );
}
