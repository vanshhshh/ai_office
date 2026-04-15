import assert from 'node:assert/strict';
import { policyRuntimeHealth } from '../src/index';

const health = policyRuntimeHealth();

assert.equal(health.status, 'ready');
assert.ok(health.timestamp.length > 0);

console.log('policy-runtime tests passed');
