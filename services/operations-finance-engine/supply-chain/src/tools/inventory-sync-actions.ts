export type InventoryToolkit =
  | 'shopify'
  | 'google_sheets'
  | 'airtable'
  | 'supabase';
export type FinanceToolkit = 'quickbooks' | 'xero';

export interface InventorySyncAction {
  actionType: 'sync_inventory_record';
  toolkitSlug: InventoryToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export interface ExpenseSyncAction {
  actionType: 'sync_procurement_expense';
  toolkitSlug: FinanceToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createInventorySyncAction(input: {
  toolkit: InventoryToolkit;
  sku: string;
  quantity: number;
  reorderPoint: number;
}): InventorySyncAction {
  return {
    actionType: 'sync_inventory_record',
    toolkitSlug: input.toolkit,
    toolSlug: (() => {
      switch (input.toolkit) {
        case 'shopify':
          return 'SHOPIFY_UPDATE_INVENTORY_LEVEL';
        case 'google_sheets':
          return 'GOOGLESHEETS_UPDATE_ROW';
        case 'airtable':
          return 'AIRTABLE_UPDATE_RECORD';
        case 'supabase':
          return 'SUPABASE_UPSERT_ROW';
      }
    })(),
    estimatedCost: 18,
    payload: {
      sku: input.sku,
      quantity: input.quantity,
      reorderPoint: input.reorderPoint
    }
  };
}

export function createExpenseSyncAction(input: {
  toolkit: FinanceToolkit;
  amount: number;
  note: string;
}): ExpenseSyncAction {
  return {
    actionType: 'sync_procurement_expense',
    toolkitSlug: input.toolkit,
    toolSlug:
      input.toolkit === 'quickbooks'
        ? 'QUICKBOOKS_CREATE_EXPENSE'
        : 'XERO_CREATE_EXPENSE',
    estimatedCost: 26,
    payload: {
      amount: input.amount,
      note: input.note
    }
  };
}
