import {
  buildFinanceSnapshot,
  createAndProcessInvoiceReal,
  createInvoice,
  issueInvoice,
  listExpenses,
  listInvoices,
  markInvoicePaid,
  recordExpense
} from './service';

export const financeBillingController = {
  createInvoice,
  issueInvoice,
  createAndProcessInvoiceReal,
  markInvoicePaid,
  recordExpense,
  listInvoices,
  listExpenses,
  buildFinanceSnapshot
};
