import assert from 'node:assert/strict';
import {
  detectSupportPressure,
  routeTickets,
  summarizeSupport
} from '../src/service';

async function testRoutingAndSummary(): Promise<void> {
  const routed = routeTickets([
    {
      ticketId: 't1',
      source: 'portal',
      category: 'technical',
      severity: 'high',
      customerTier: 'enterprise'
    },
    {
      ticketId: 't2',
      source: 'email',
      category: 'billing',
      severity: 'low',
      customerTier: 'standard'
    },
    {
      ticketId: 't3',
      source: 'chat',
      category: 'security',
      severity: 'critical',
      customerTier: 'premium'
    }
  ]);

  assert.equal(routed.length, 3);
  assert.ok(routed.some((ticket) => ticket.escalated));

  const summary = summarizeSupport(routed);
  assert.equal(summary.totalTickets, 3);
  assert.ok(summary.averageSlaHours > 0);
  assert.equal(summary.queueLoad.security_response >= 1, true);
}

async function testSupportPressure(): Promise<void> {
  const pressure = detectSupportPressure({
    totalTickets: 130,
    escalatedTickets: 28,
    averageSlaHours: 4,
    queueLoad: {
      billing_ops: 20,
      tech_support: 60,
      security_response: 30,
      product_feedback: 20
    }
  });

  assert.equal(pressure.pressureLevel, 'high');
}

async function run(): Promise<void> {
  await testRoutingAndSummary();
  await testSupportPressure();
  console.log('service-support tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
