import assert from 'node:assert/strict';
import {
  buildJobOptions,
  tenantDlqName,
  tenantQueueName,
  type ExternalActionJobPayload
} from '../src';

async function testQueueNaming(): Promise<void> {
  const scope = {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  };

  assert.equal(
    tenantQueueName(scope),
    'tenant-tenant-a-workspace-workspace-1-external-actions'
  );
  assert.equal(
    tenantDlqName(scope),
    'tenant-tenant-a-workspace-workspace-1-external-actions-dlq'
  );
}

async function testRetryPolicyMapping(): Promise<void> {
  const critical = buildJobOptions({ priority: 'critical' });
  assert.equal(critical.attempts, 5);
  assert.equal(critical.priority, 1);

  const low = buildJobOptions({ priority: 'low' });
  assert.equal(low.attempts, 3);
  assert.equal(low.priority, 10);
}

async function testPayloadShape(): Promise<void> {
  const payload: ExternalActionJobPayload = {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    jobType: 'composio.execute',
    traceId: 'trace-1',
    actionType: 'test-action',
    toolSlug: 'SLACK_SEND_MESSAGE',
    arguments: {
      message: 'hello'
    },
    executionMode: 'real',
    source: 'external_action',
    priority: 'high',
    requestedAt: new Date().toISOString()
  };

  assert.equal(payload.jobType, 'composio.execute');
  assert.equal(payload.priority, 'high');
}

async function run(): Promise<void> {
  await testQueueNaming();
  await testRetryPolicyMapping();
  await testPayloadShape();
  console.log('job-queue tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
