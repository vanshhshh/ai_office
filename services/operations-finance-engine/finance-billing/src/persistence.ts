import {
  PostgresStateStore,
  type SqlClient
} from '../../../../packages/persistence-backplane/src';
import type {
  ExpenseRecord,
  FinancePersistenceAdapter,
  Invoice
} from './service';

export class FinancePostgresPersistenceAdapter implements FinancePersistenceAdapter {
  constructor(private readonly store: PostgresStateStore) {}

  async upsertInvoice(invoice: Invoice): Promise<void> {
    await this.store.upsertSubscription(
      {
        tenantId: invoice.tenantId,
        workspaceId: invoice.workspaceId
      },
      {
        tenantId: invoice.tenantId,
        workspaceId: invoice.workspaceId,
        plan: 'finance-invoice',
        status: invoice.status,
        stripeCustomerId: invoice.clientId,
        baseFee: invoice.amount,
        currency: 'USD',
        hardThrottle: false
      }
    );
  }

  async appendExpense(expense: ExpenseRecord): Promise<void> {
    await this.store.appendSpend(
      {
        tenantId: expense.tenantId,
        workspaceId: expense.workspaceId
      },
      {
        id: expense.id,
        tenantId: expense.tenantId,
        workspaceId: expense.workspaceId,
        agentId: 'finance-billing',
        engineId: 'finance-billing',
        amount: expense.amount,
        note: expense.note
      }
    );
  }
}

export function createFinancePostgresPersistenceAdapter(client: SqlClient): FinancePostgresPersistenceAdapter {
  return new FinancePostgresPersistenceAdapter(new PostgresStateStore(client));
}
