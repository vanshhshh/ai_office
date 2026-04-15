import assert from 'node:assert/strict';
import {
  evaluateCandidates,
  onboardingChecklist,
  predictAttritionRisk,
  runTalentOpsReal
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testCandidateEvaluation(): Promise<void> {
  const evaluations = evaluateCandidates([
    {
      id: 'cand-1',
      name: 'Riya',
      role: 'Ops Analyst',
      experienceYears: 6,
      interviewScore: 84,
      skillMatchScore: 88,
      culturalFitScore: 80
    },
    {
      id: 'cand-2',
      name: 'Arun',
      role: 'Ops Analyst',
      experienceYears: 2,
      interviewScore: 58,
      skillMatchScore: 55,
      culturalFitScore: 60
    }
  ]);

  assert.equal(evaluations.length, 2);
  const top = evaluations.find((item) => item.candidateId === 'cand-1');
  const low = evaluations.find((item) => item.candidateId === 'cand-2');
  assert.ok(top);
  assert.ok(low);
  assert.equal(top?.recommendation, 'hire');
  assert.ok(['hold', 'reject'].includes(low?.recommendation ?? ''));
}

async function testOnboardingAndAttritionRisk(): Promise<void> {
  const checklist = onboardingChecklist('Ops Analyst');
  assert.equal(checklist.length, 4);
  assert.ok(checklist[0].includes('Ops Analyst'));

  const risks = predictAttritionRisk([
    {
      employeeId: 'emp-1',
      engagementScore: 78,
      workloadScore: 55,
      managerSupportScore: 82
    },
    {
      employeeId: 'emp-2',
      engagementScore: 45,
      workloadScore: 80,
      managerSupportScore: 48
    }
  ]);

  assert.equal(risks.length, 2);
  assert.ok(risks.some((item) => item.risk === 'high'));
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'BAMBOOHR_CREATE_JOB' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: `hr-${Date.now()}` },
          error: null
        };
      }
    },
    toolkits: {
      async get(): Promise<ComposioToolkitsListLike> {
        return { items: [] };
      },
      async authorize(): Promise<ComposioConnectionRequestLike> {
        return { id: 'conn-auth', status: 'INITIATED' };
      }
    },
    connectedAccounts: {
      async list(): Promise<{ items: ComposioConnectedAccountLike[] }> {
        return { items: [] };
      },
      async get(connectionId: string): Promise<ComposioConnectedAccountLike> {
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'bamboohr' } };
      },
      async delete(): Promise<unknown> {
        return {};
      },
      async link(): Promise<ComposioConnectionRequestLike> {
        return { id: 'conn-link', status: 'INITIATED' };
      }
    },
    async create(): Promise<{
      sessionId: string;
      mcp: {
        url: string;
        headers: Record<string, string>;
      };
    }> {
      return {
        sessionId: 'session',
        mcp: {
          url: 'https://mcp.example/session',
          headers: {}
        }
      };
    }
  };
}

async function testHrTalentRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await runTalentOpsReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-hr',
    roleToHire: 'Ops Analyst',
    location: 'Bengaluru',
    candidates: [
      {
        id: 'cand-1',
        name: 'Riya',
        role: 'Ops Analyst',
        experienceYears: 6,
        interviewScore: 84,
        skillMatchScore: 88,
        culturalFitScore: 80
      }
    ],
    pulses: [
      {
        employeeId: 'emp-1',
        engagementScore: 76,
        workloadScore: 62,
        managerSupportScore: 82
      }
    ],
    connectedAccountByToolkit: {
      bamboohr: 'conn-bamboo'
    }
  });

  assert.equal(result.attempted, 2);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testCandidateEvaluation();
  await testOnboardingAndAttritionRisk();
  await testHrTalentRealExecution();
  console.log('hr-talent tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
