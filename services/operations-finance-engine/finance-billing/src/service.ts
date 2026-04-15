import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';

export interface FinanceScope {
  tenantId: string;
  workspaceId: string;
}

export interface Invoice {
  invoiceId: string;
  tenantId: string;
  workspaceId: string;
  clientId: string;
  amount: number;
  status: 'draft' | 'issued' | 'paid' | 'overdue';
  dueDate: string;
}

export interface ExpenseRecord {
  id: string;
  tenantId: string;
  workspaceId: string;
  category: 'payroll' | 'ads' | 'tools' | 'vendor' | 'infra' | 'other';
  amount: number;
  timestamp: string;
  note?: string;
}

export interface FinanceSnapshot {
  totalInvoiced: number;
  totalPaid: number;
  totalExpenses: number;
  netCashFlow: number;
  burnRateMonthly: number;
}

export interface FinanceRealAction {
  action: 'create_invoice' | 'finalize_invoice' | 'pay_invoice';
  toolSlug: string;
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface StripeInvoiceFlowResult {
  invoice: Invoice;
  actions: FinanceRealAction[];
  totalSpend: number;
}

export interface FinancePersistenceAdapter {
  upsertInvoice(invoice: Invoice): Promise<void> | void;
  appendExpense(expense: ExpenseRecord): Promise<void> | void;
}

const invoices: Invoice[] = [];
const expenses: ExpenseRecord[] = [];
let financePersistenceAdapter: FinancePersistenceAdapter | undefined;
const DEFAULT_SCOPE = {
  tenantId: 'public',
  workspaceId: 'default'
};

function normalizeScope(scope?: Partial<FinanceScope>): FinanceScope {
  return {
    tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
    workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId
  };
}

function scopeMatches(
  record: { tenantId: string; workspaceId: string },
  scope?: Partial<FinanceScope>
): boolean {
  if (!scope) {
    return true;
  }

  if (scope.tenantId && record.tenantId !== scope.tenantId) {
    return false;
  }

  if (scope.workspaceId && record.workspaceId !== scope.workspaceId) {
    return false;
  }

  return true;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function setFinancePersistenceAdapter(adapter?: FinancePersistenceAdapter): void {
  financePersistenceAdapter = adapter;
}

export function createInvoice(input: {
  clientId: string;
  amount: number;
  dueDate: string;
  tenantId?: string;
  workspaceId?: string;
}): Invoice {
  const scope = normalizeScope(input);
  const invoice: Invoice = {
    invoiceId: `inv-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    clientId: input.clientId,
    amount: input.amount,
    status: 'draft',
    dueDate: input.dueDate
  };

  invoices.push(invoice);
  if (financePersistenceAdapter) {
    void financePersistenceAdapter.upsertInvoice(invoice);
  }
  return invoice;
}

export function issueInvoice(invoiceId: string): Invoice | undefined {
  const invoice = invoices.find((item) => item.invoiceId === invoiceId);
  if (!invoice) {
    return undefined;
  }

  invoice.status = 'issued';
  if (financePersistenceAdapter) {
    void financePersistenceAdapter.upsertInvoice(invoice);
  }
  return invoice;
}

export function markInvoicePaid(invoiceId: string): Invoice | undefined {
  const invoice = invoices.find((item) => item.invoiceId === invoiceId);
  if (!invoice) {
    return undefined;
  }

  invoice.status = 'paid';
  if (financePersistenceAdapter) {
    void financePersistenceAdapter.upsertInvoice(invoice);
  }
  return invoice;
}

export function recordExpense(input: {
  category: ExpenseRecord['category'];
  amount: number;
  tenantId?: string;
  workspaceId?: string;
  note?: string;
}): ExpenseRecord {
  const scope = normalizeScope(input);
  const expense: ExpenseRecord = {
    id: `exp-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    category: input.category,
    amount: input.amount,
    timestamp: nowIso(),
    note: input.note
  };

  expenses.push(expense);
  if (financePersistenceAdapter) {
    void financePersistenceAdapter.appendExpense(expense);
  }
  return expense;
}

export function listInvoices(scope?: Partial<FinanceScope>): Invoice[] {
  return invoices.filter((invoice) => scopeMatches(invoice, scope));
}

export function listExpenses(scope?: Partial<FinanceScope>): ExpenseRecord[] {
  return expenses.filter((expense) => scopeMatches(expense, scope));
}

export function buildFinanceSnapshot(scope?: Partial<FinanceScope>): FinanceSnapshot {
  const scopedInvoices = listInvoices(scope);
  const scopedExpenses = listExpenses(scope);
  const totalInvoiced = scopedInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const totalPaid = scopedInvoices
    .filter((invoice) => invoice.status === 'paid')
    .reduce((sum, invoice) => sum + invoice.amount, 0);
  const totalExpenses = scopedExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  const netCashFlow = totalPaid - totalExpenses;
  const burnRateMonthly = Number((totalExpenses * 1.15).toFixed(2));

  return {
    totalInvoiced,
    totalPaid,
    totalExpenses,
    netCashFlow,
    burnRateMonthly
  };
}

export async function createAndProcessInvoiceReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  clientId: string;
  amount: number;
  dueDate: string;
  autoPay?: boolean;
  connectedStripeAccountId?: string;
}): Promise<StripeInvoiceFlowResult> {
  const invoice = createInvoice({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    clientId: input.clientId,
    amount: input.amount,
    dueDate: input.dueDate
  });
  issueInvoice(invoice.invoiceId);

  const engineId = 'finance-billing';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };
  if (!getBudgetState(engineId, scope)) {
    configureBudget({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      monthlyCeiling: 220_000,
      currency: 'INR'
    });
  }

  const actions: FinanceRealAction[] = [];
  type StripeStep = {
    action: FinanceRealAction['action'];
    toolSlug: string;
    cost: number;
    payload: Record<string, unknown>;
  };
  const steps: StripeStep[] = [
    {
      action: 'create_invoice',
      toolSlug: 'STRIPE_CREATE_INVOICE',
      cost: 15,
      payload: {
        invoiceId: invoice.invoiceId,
        customerId: input.clientId,
        amount: input.amount,
        dueDate: input.dueDate
      }
    },
    {
      action: 'finalize_invoice',
      toolSlug: 'STRIPE_FINALIZE_INVOICE',
      cost: 10,
      payload: {
        invoiceId: invoice.invoiceId
      }
    }
  ];

  if (input.autoPay) {
    steps.push({
      action: 'pay_invoice',
      toolSlug: 'STRIPE_PAY_INVOICE',
      cost: 12,
      payload: {
        invoiceId: invoice.invoiceId
      }
    });
  }

  for (const step of steps) {
    const budgetDecision = checkBudget(engineId, step.cost, scope);
    if (!budgetDecision.allowed) {
      actions.push({
        action: step.action,
        toolSlug: step.toolSlug,
        successful: false,
        reason: budgetDecision.reason,
        cost: 0
      });
      await recordAuditEvent({
        objectiveId: input.objectiveId ?? 'finance-stripe-invoice-flow',
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: `budget_block_${step.action}`,
        status: 'warning',
        riskImpact: 14
      });
      continue;
    }

    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug: step.toolSlug,
      arguments: step.payload,
      connectedAccountId: input.connectedStripeAccountId,
      actionType: step.action,
      toolkitSlug: 'stripe',
      objectiveId: input.objectiveId ?? 'finance-stripe-invoice-flow',
      engineId,
      agentId: engineId,
      priority: 'high',
      executionMode: 'real',
      source: 'external_action'
    });

    if (execution.successful) {
      commitSpend({
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        amount: step.cost,
        objectiveId: input.objectiveId,
        note: `Stripe action ${step.action}`
      });
      if (step.action === 'pay_invoice') {
        markInvoicePaid(invoice.invoiceId);
      }
    }

    actions.push({
      action: step.action,
      toolSlug: step.toolSlug,
      successful: execution.successful,
      reason: execution.successful ? 'Stripe action executed' : execution.error ?? 'Tool action failed',
      cost: execution.successful ? step.cost : 0,
      externalId:
        typeof execution.data.id === 'string'
          ? execution.data.id
          : typeof execution.data.invoiceId === 'string'
            ? execution.data.invoiceId
            : undefined
    });

    await recordAuditEvent({
      objectiveId: input.objectiveId ?? 'finance-stripe-invoice-flow',
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      action: step.action,
      status: execution.successful ? 'success' : 'failure',
      riskImpact: execution.successful ? 4 : 19
    });
  }

  return {
    invoice: invoices.find((item) => item.invoiceId === invoice.invoiceId) ?? invoice,
    actions,
    totalSpend: actions.reduce((sum, action) => sum + action.cost, 0)
  };
}
