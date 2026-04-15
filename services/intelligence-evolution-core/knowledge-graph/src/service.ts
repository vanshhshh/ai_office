import {
  initializeObservability,
  recordKnowledgeGraphWrite,
  startTelemetrySpan
} from '../../../../packages/observability-plane/src';

export interface GraphScope {
  tenantId: string;
  workspaceId: string;
  agentId: string;
}

export interface DecisionRecord {
  id: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  objectiveId: string;
  engineId: string;
  summary: string;
  estimatedCost: number;
  timestamp: string;
}

export interface OutcomeRecord {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  decisionId: string;
  objectiveId: string;
  success: boolean;
  kpiDelta: number;
  note: string;
  timestamp: string;
}

export interface RelationRecord {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  from: string;
  to: string;
  relation: string;
  timestamp: string;
}

export interface KnowledgePersistenceAdapter {
  recordDecision(decision: DecisionRecord): Promise<void> | void;
  recordOutcome(outcome: OutcomeRecord): Promise<void> | void;
  recordRelation(relation: RelationRecord): Promise<void> | void;
}

const decisions = new Map<string, DecisionRecord>();
const outcomes = new Map<string, OutcomeRecord[]>();
const relations: RelationRecord[] = [];
let knowledgePersistenceAdapter: KnowledgePersistenceAdapter | undefined;

const DEFAULT_SCOPE = {
  tenantId: 'public',
  workspaceId: 'default'
};

function strictRuntime(): boolean {
  return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function normalizeScope(scope?: Partial<GraphScope>): GraphScope {
  if (strictRuntime() && (!scope?.tenantId || !scope?.workspaceId)) {
    throw new Error('Knowledge graph scope requires tenantId and workspaceId in production runtime');
  }

  return {
    tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
    workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
    agentId: scope?.agentId ?? 'unassigned-agent'
  };
}

function scopeMatches(
  record: { tenantId: string; workspaceId: string; agentId: string },
  scope?: Partial<GraphScope>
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

  if (scope.agentId && record.agentId !== scope.agentId) {
    return false;
  }

  return true;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function setKnowledgePersistenceAdapter(adapter?: KnowledgePersistenceAdapter): void {
  knowledgePersistenceAdapter = adapter;
}

export function recordDecision(input: {
  objectiveId: string;
  engineId: string;
  tenantId?: string;
  workspaceId?: string;
  agentId?: string;
  summary: string;
  estimatedCost: number;
}): DecisionRecord {
  void initializeObservability({
    serviceName: 'knowledge-graph'
  });
  const scope = normalizeScope({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId ?? input.engineId
  });
  const span = startTelemetrySpan('knowledge_graph.record_decision', {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: scope.agentId,
    objectiveId: input.objectiveId,
    actionType: 'knowledge_graph_record_decision',
    executionMode: 'real'
  });

  try {
    const decision: DecisionRecord = {
      id: `${scope.tenantId}:${scope.workspaceId}:${input.engineId}:${Date.now()}:${Math.random().toString(16).slice(2, 8)}`,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: scope.agentId,
      objectiveId: input.objectiveId,
      engineId: input.engineId,
      summary: input.summary,
      estimatedCost: input.estimatedCost,
      timestamp: nowIso()
    };

    decisions.set(decision.id, decision);
    if (!knowledgePersistenceAdapter && strictRuntime()) {
      throw new Error('Knowledge persistence adapter is required in production runtime');
    }
    if (knowledgePersistenceAdapter) {
      void knowledgePersistenceAdapter.recordDecision(decision);
    }

    recordKnowledgeGraphWrite({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: scope.agentId,
      objectiveId: input.objectiveId,
      actionType: 'record_decision',
      success: true
    });
    span.setStatus({
      code: 1
    });
    return decision;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    recordKnowledgeGraphWrite({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: scope.agentId,
      objectiveId: input.objectiveId,
      actionType: 'record_decision',
      success: false,
      error: message
    });
    span.recordException(error instanceof Error ? error : new Error(message));
    span.setStatus({
      code: 2,
      message
    });
    throw error;
  } finally {
    span.end();
  }
}

export function recordOutcome(input: {
  decisionId: string;
  objectiveId: string;
  tenantId?: string;
  workspaceId?: string;
  agentId?: string;
  success: boolean;
  kpiDelta: number;
  note: string;
}): OutcomeRecord {
  void initializeObservability({
    serviceName: 'knowledge-graph'
  });
  const scope = normalizeScope({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId
  });
  const span = startTelemetrySpan('knowledge_graph.record_outcome', {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: scope.agentId,
    objectiveId: input.objectiveId,
    actionType: 'knowledge_graph_record_outcome',
    executionMode: 'real'
  });

  try {
    const outcome: OutcomeRecord = {
      decisionId: input.decisionId,
      objectiveId: input.objectiveId,
      success: input.success,
      kpiDelta: input.kpiDelta,
      note: input.note,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: scope.agentId,
      timestamp: nowIso()
    };

    const existing = outcomes.get(input.decisionId) ?? [];
    existing.push(outcome);
    outcomes.set(input.decisionId, existing);
    if (!knowledgePersistenceAdapter && strictRuntime()) {
      throw new Error('Knowledge persistence adapter is required in production runtime');
    }
    if (knowledgePersistenceAdapter) {
      void knowledgePersistenceAdapter.recordOutcome(outcome);
    }

    recordKnowledgeGraphWrite({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: scope.agentId,
      objectiveId: input.objectiveId,
      actionType: 'record_outcome',
      success: true
    });
    span.setStatus({
      code: 1
    });
    return outcome;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    recordKnowledgeGraphWrite({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: scope.agentId,
      objectiveId: input.objectiveId,
      actionType: 'record_outcome',
      success: false,
      error: message
    });
    span.recordException(error instanceof Error ? error : new Error(message));
    span.setStatus({
      code: 2,
      message
    });
    throw error;
  } finally {
    span.end();
  }
}

export function linkEntities(
  from: string,
  to: string,
  relation: string,
  scope?: Partial<GraphScope>
): RelationRecord {
  void initializeObservability({
    serviceName: 'knowledge-graph'
  });
  const normalized = normalizeScope(scope);
  const span = startTelemetrySpan('knowledge_graph.link_entities', {
    tenantId: normalized.tenantId,
    workspaceId: normalized.workspaceId,
    agentId: normalized.agentId,
    actionType: 'knowledge_graph_link_entities',
    executionMode: 'real'
  });

  try {
    const link: RelationRecord = {
      tenantId: normalized.tenantId,
      workspaceId: normalized.workspaceId,
      agentId: normalized.agentId,
      from,
      to,
      relation,
      timestamp: nowIso()
    };

    relations.push(link);
    if (!knowledgePersistenceAdapter && strictRuntime()) {
      throw new Error('Knowledge persistence adapter is required in production runtime');
    }
    if (knowledgePersistenceAdapter) {
      void knowledgePersistenceAdapter.recordRelation(link);
    }

    recordKnowledgeGraphWrite({
      tenantId: normalized.tenantId,
      workspaceId: normalized.workspaceId,
      agentId: normalized.agentId,
      objectiveId: undefined,
      actionType: 'link_entities',
      success: true
    });
    span.setStatus({
      code: 1
    });
    return link;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    recordKnowledgeGraphWrite({
      tenantId: normalized.tenantId,
      workspaceId: normalized.workspaceId,
      agentId: normalized.agentId,
      objectiveId: undefined,
      actionType: 'link_entities',
      success: false,
      error: message
    });
    span.recordException(error instanceof Error ? error : new Error(message));
    span.setStatus({
      code: 2,
      message
    });
    throw error;
  } finally {
    span.end();
  }
}

export function getObjectiveTimeline(objectiveId: string): {
  decisions: DecisionRecord[];
  outcomes: OutcomeRecord[];
  relations: RelationRecord[];
} {
  return getObjectiveTimelineScoped(objectiveId);
}

export function getObjectiveTimelineScoped(
  objectiveId: string,
  scope?: Partial<GraphScope>
): {
  decisions: DecisionRecord[];
  outcomes: OutcomeRecord[];
  relations: RelationRecord[];
} {
  const objectiveDecisions = Array.from(decisions.values()).filter(
    (decision) => decision.objectiveId === objectiveId && scopeMatches(decision, scope)
  );

  const objectiveOutcomes = objectiveDecisions.flatMap(
    (decision) =>
      (outcomes.get(decision.id) ?? []).filter((outcome) => scopeMatches(outcome, scope))
  );

  const relatedEntityIds = new Set<string>(objectiveDecisions.map((decision) => decision.id));
  const objectiveRelations = relations.filter(
    (relation) =>
      (relatedEntityIds.has(relation.from) || relatedEntityIds.has(relation.to)) &&
      scopeMatches(relation, scope)
  );

  return {
    decisions: objectiveDecisions,
    outcomes: objectiveOutcomes,
    relations: objectiveRelations
  };
}

export function listDecisionRecords(scope?: Partial<GraphScope>): DecisionRecord[] {
  return Array.from(decisions.values()).filter((decision) => scopeMatches(decision, scope));
}
