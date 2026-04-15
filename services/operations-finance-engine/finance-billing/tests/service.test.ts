import assert from 'node:assert/strict';
import {
  buildFinanceSnapshot,
  createAndProcessInvoiceReal,
  createInvoice,
  issueInvoice,
  listInvoices,
  markInvoicePaid,
  recordExpense
} from '../src/service';
import {
  setComposioClientForTests,
  type ComposioSdkClient
} from '../../../../packages/composio-integration/src';

function testComposioClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'STRIPE_CREATE_INVOICE' } }];
      },
      async execute(): Promise<{
        successful: boolean;
        data: Record<string, unknown>;
        error: string | null;
      }> {
        return {
          successful: true,
          data: {
            invoiceId: 'stripe-inv-1'
          },
          error: null
        };
      }
    },
    toolkits: {
      async get(): Promise<unknown> {
        return { items: [] };
      },
      async authorize() {
        return {
          id: 'conn-1',
          status: 'INITIATED'
        };
      }
    },
    connectedAccounts: {
      async list() {
        return { items: [] };
      },
      async get() {
        return { id: 'conn-1', status: 'ACTIVE' };
      },
      async delete() {
        return {};
      },
      async link() {
        return { id: 'conn-1', status: 'INITIATED' };
      }
    },
    async create() {
      return {
        sessionId: 'session-1',
        mcp: {
          url: 'https://mcp.example',
          headers: {}
        }
      };
    }
  };
}

async function testInvoiceLifecycleAndSnapshot(): Promise<void> {
  const invoice = createInvoice({
    clientId: 'client-ops-1',
    amount: 150_000,
    dueDate: '2026-03-30'
  });

  const issued = issueInvoice(invoice.invoiceId);
  assert.equal(issued?.status, 'issued');

  const paid = markInvoicePaid(invoice.invoiceId);
  assert.equal(paid?.status, 'paid');

  recordExpense({
    category: 'vendor',
    amount: 30_000,
    note: 'Infrastructure vendor payment'
  });
  recordExpense({
    category: 'tools',
    amount: 8_000,
    note: 'Monitoring and analytics tooling'
  });

  const snapshot = buildFinanceSnapshot();
  assert.ok(snapshot.totalInvoiced >= 150_000);
  assert.ok(snapshot.totalPaid >= 150_000);
  assert.ok(snapshot.totalExpenses >= 38_000);
  assert.equal(snapshot.netCashFlow, snapshot.totalPaid - snapshot.totalExpenses);
}

async function testDraftInvoiceNotCountedAsPaid(): Promise<void> {
  createInvoice({
    clientId: 'client-ops-2',
    amount: 75_000,
    dueDate: '2026-04-15'
  });

  const snapshot = buildFinanceSnapshot();
  assert.ok(snapshot.totalInvoiced >= snapshot.totalPaid);
}

async function testTenantScopedFinanceViews(): Promise<void> {
  const invoiceA = createInvoice({
    clientId: 'tenant-a-client',
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    amount: 100_000,
    dueDate: '2026-05-01'
  });
  const invoiceB = createInvoice({
    clientId: 'tenant-b-client',
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    amount: 80_000,
    dueDate: '2026-05-01'
  });

  issueInvoice(invoiceA.invoiceId);
  markInvoicePaid(invoiceA.invoiceId);
  issueInvoice(invoiceB.invoiceId);

  recordExpense({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    category: 'infra',
    amount: 20_000
  });
  recordExpense({
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    category: 'infra',
    amount: 10_000
  });

  const tenantASnapshot = buildFinanceSnapshot({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  const tenantBSnapshot = buildFinanceSnapshot({
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1'
  });

  assert.ok(tenantASnapshot.totalInvoiced >= 100_000);
  assert.ok(tenantBSnapshot.totalInvoiced >= 80_000);
  assert.ok(tenantASnapshot.totalPaid >= 100_000);
  assert.equal(tenantBSnapshot.totalPaid, 0);

  const tenantAInvoices = listInvoices({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  assert.ok(tenantAInvoices.every((invoice) => invoice.tenantId === 'tenant-a'));
}

async function testRealStripeInvoiceFlow(): Promise<void> {
  setComposioClientForTests(testComposioClient());
  const result = await createAndProcessInvoiceReal({
    tenantId: 'tenant-stripe',
    workspaceId: 'workspace-2',
    clientId: 'cus_123',
    amount: 45_000,
    dueDate: '2026-06-01',
    autoPay: true
  });

  assert.equal(result.actions.length, 3);
  assert.equal(result.actions.filter((action) => action.successful).length, 3);
  assert.equal(result.invoice.status, 'paid');
  assert.ok(result.totalSpend > 0);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testInvoiceLifecycleAndSnapshot();
  await testDraftInvoiceNotCountedAsPaid();
  await testTenantScopedFinanceViews();
  await testRealStripeInvoiceFlow();
  console.log('finance-billing tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
