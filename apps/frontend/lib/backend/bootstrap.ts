import { getSharedSqlClient } from '../../../../packages/persistence-backplane/src/sql-client';
import { createBudgetPostgresPersistenceAdapter } from '../../../../services/autonomy-control-layer/budget-governor/src/persistence';
import { setBudgetPersistenceAdapter } from '../../../../services/autonomy-control-layer/budget-governor/src/service';
import { createGoalPostgresPersistenceAdapter } from '../../../../services/autonomy-control-layer/goal-objective-engine/src/persistence';
import { setGoalPersistenceAdapter } from '../../../../services/autonomy-control-layer/goal-objective-engine/src/service';
import { createAuditPostgresPersistenceAdapter } from '../../../../services/governance-risk-engine/audit-risk-intelligence/src/persistence';
import { setAuditPersistenceAdapter } from '../../../../services/governance-risk-engine/audit-risk-intelligence/src/service';
import { createIntegrationsPostgresPersistenceAdapter } from '../../../../services/integrations-core/src/persistence';
import { setIntegrationsPersistenceAdapter } from '../../../../services/integrations-core/src/service';
import { createBillingPostgresPersistenceAdapter } from '../../../../services/operations-finance-engine/saas-billing-core/src/persistence';
import { setBillingPersistenceAdapter } from '../../../../services/operations-finance-engine/saas-billing-core/src/service';
import { createKnowledgeGraphPostgresPersistenceAdapter } from '../../../../services/intelligence-evolution-core/knowledge-graph/src/persistence';
import { setKnowledgePersistenceAdapter } from '../../../../services/intelligence-evolution-core/knowledge-graph/src/service';
import { createPostgresToolkitCriticalityOverrideAdapter } from '../../../../packages/persistence-backplane/src/toolkit-criticality-overrides-adapter';
import { setToolkitCriticalityOverridePersistenceAdapter } from '../../../../packages/agent-framework/src/toolkit-criticality-map';
import { getBackendEnv } from './env';

let initialized = false;

export function initializeBackendRuntime(): void {
  if (initialized) {
    return;
  }

  getBackendEnv();
  process.env.AI_OFFICE_ENFORCE_REAL_MODE = 'true';
  process.env.BILLING_ENFORCEMENT_MODE = 'required';

  const client = getSharedSqlClient();
  setBudgetPersistenceAdapter(createBudgetPostgresPersistenceAdapter(client));
  setGoalPersistenceAdapter(createGoalPostgresPersistenceAdapter(client));
  setAuditPersistenceAdapter(createAuditPostgresPersistenceAdapter(client));
  setIntegrationsPersistenceAdapter(createIntegrationsPostgresPersistenceAdapter(client));
  setBillingPersistenceAdapter(createBillingPostgresPersistenceAdapter(client));
  setKnowledgePersistenceAdapter(createKnowledgeGraphPostgresPersistenceAdapter(client));
  setToolkitCriticalityOverridePersistenceAdapter(createPostgresToolkitCriticalityOverrideAdapter(client));

  initialized = true;
}
