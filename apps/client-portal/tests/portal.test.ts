import assert from 'node:assert/strict';
import { bootstrapApp } from '../src/main';
import { renderRoute, routes } from '../src/routes';
import {
  clearRequests,
  createRequest,
  getRequest,
  listRequests,
  updateRequestStatus
} from '../src/requests';
import { evaluateServiceStatus, getServiceStatus } from '../src/status';

async function testRequestLifecycle(): Promise<void> {
  clearRequests();

  const first = createRequest({
    objective: 'Deploy autonomous outreach workflow',
    owner: 'growth@stuly.ai',
    priority: 'high'
  });
  const second = createRequest({
    objective: 'Refresh SEO landing pages',
    owner: 'marketing@stuly.ai',
    priority: 'medium'
  });

  assert.equal(first.id, 'req-0001');
  assert.equal(second.id, 'req-0002');
  assert.equal(listRequests().length, 2);

  updateRequestStatus(first.id, 'in_review');
  updateRequestStatus(second.id, 'fulfilled');

  assert.equal(getRequest(first.id)?.status, 'in_review');
  assert.equal(getRequest(second.id)?.status, 'fulfilled');
}

async function testServiceStatus(): Promise<void> {
  clearRequests();
  assert.equal(getServiceStatus(), 'idle');

  for (let index = 0; index < 9; index += 1) {
    createRequest({
      objective: `Objective ${index}`,
      owner: 'ops@stuly.ai',
      priority: 'medium'
    });
  }

  const degraded = evaluateServiceStatus();
  assert.equal(degraded.state, 'degraded');
  assert.equal(degraded.pendingRequests, 9);

  for (let index = 10; index < 21; index += 1) {
    createRequest({
      objective: `Objective ${index}`,
      owner: 'ops@stuly.ai',
      priority: 'medium'
    });
  }

  const overloaded = evaluateServiceStatus();
  assert.equal(overloaded.state, 'overloaded');
  assert.equal(overloaded.totalRequests, 20);
}

async function testRoutesAndBootstrap(): Promise<void> {
  for (const route of routes) {
    const rendered = renderRoute(route);
    assert.match(rendered, /<!doctype html>/i);
    assert.ok(!rendered.includes('Route Not Found'));
  }

  const unknown = renderRoute('/missing');
  assert.ok(unknown.includes('Route Not Found'));

  const boot = bootstrapApp('/requests');
  assert.match(boot, /Client Requests/);
}

async function run(): Promise<void> {
  await testRequestLifecycle();
  await testServiceStatus();
  await testRoutesAndBootstrap();
  console.log('client-portal tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
