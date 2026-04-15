import assert from 'node:assert/strict';
import {
  AISdkClient,
  getBudgetWindowUsage,
  resetBudgetWindowUsage,
  type AICompletionRequest,
  type AICompletionResponse,
  type AIProvider
} from '../src';

class StubProvider implements AIProvider {
  id = 'stub-provider';
  private invocationCount = 0;

  constructor(
    private readonly behavior: (
      request: AICompletionRequest,
      invocationCount: number
    ) => AICompletionResponse | Promise<AICompletionResponse>
  ) {}

  async complete(request: AICompletionRequest): Promise<AICompletionResponse> {
    this.invocationCount += 1;
    return this.behavior(request, this.invocationCount);
  }
}

async function testRetriesAndRecord(): Promise<void> {
  const provider = new StubProvider((request, count) => {
    if (count === 1) {
      throw new Error('temporary provider failure');
    }

    return {
      provider: 'stub-provider',
      model: request.model,
      text: 'ok',
      inputTokens: 10,
      outputTokens: 5,
      totalCostUnits: 3,
      finishReason: 'stop'
    };
  });

  const sdk = new AISdkClient(provider, {
    retryPolicy: {
      maxAttempts: 2,
      initialBackoffMs: 1,
      maxBackoffMs: 2,
      jitterPct: 0
    },
    defaultTimeoutMs: 1_000
  });

  const { response, record } = await sdk.complete({
    model: 'gpt-test',
    messages: [{ role: 'user', content: 'ping' }],
    maxCostUnits: 4
  });

  assert.equal(response.text, 'ok');
  assert.equal(record.attempts, 2);
  assert.equal(record.costUnits, 3);
}

async function testCostCapExceeded(): Promise<void> {
  const provider = new StubProvider((request) => ({
    provider: 'stub-provider',
    model: request.model,
    text: 'expensive',
    inputTokens: 20,
    outputTokens: 20,
    totalCostUnits: 9,
    finishReason: 'stop'
  }));

  const sdk = new AISdkClient(provider, {
    retryPolicy: {
      maxAttempts: 1,
      initialBackoffMs: 1,
      maxBackoffMs: 1,
      jitterPct: 0
    }
  });

  await assert.rejects(
    sdk.complete({
      model: 'gpt-test',
      messages: [{ role: 'user', content: 'ping' }],
      maxCostUnits: 5
    }),
    /Invocation cost exceeded limit/
  );
}

async function testBudgetWindow(): Promise<void> {
  resetBudgetWindowUsage();

  const provider = new StubProvider((request) => ({
    provider: 'stub-provider',
    model: request.model,
    text: 'budgeted',
    inputTokens: 8,
    outputTokens: 7,
    totalCostUnits: 6,
    finishReason: 'stop'
  }));

  const sdk = new AISdkClient(provider, {
    retryPolicy: {
      maxAttempts: 1,
      initialBackoffMs: 1,
      maxBackoffMs: 1,
      jitterPct: 0
    },
    budgetWindow: {
      windowKey: 'day-2026-02-23',
      maxUnitsPerWindow: 10
    }
  });

  await sdk.complete({
    model: 'gpt-test',
    messages: [{ role: 'user', content: 'first call' }],
    maxCostUnits: 6
  });

  assert.equal(getBudgetWindowUsage('day-2026-02-23'), 6);

  await assert.rejects(
    sdk.complete({
      model: 'gpt-test',
      messages: [{ role: 'user', content: 'second call' }],
      maxCostUnits: 6
    }),
    /Budget window exceeded/
  );
}

async function run(): Promise<void> {
  await testRetriesAndRecord();
  await testCostCapExceeded();
  await testBudgetWindow();
  console.log('ai-sdk-wrapper tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
