#!/usr/bin/env node

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const rootEnvPath = path.resolve(__dirname, '../../../.env');
if (typeof process.loadEnvFile === 'function' && fs.existsSync(rootEnvPath)) {
  process.loadEnvFile(rootEnvPath);
}

const args = ['tsx', 'tests/frontend.test.ts'];
const env = {
  ...process.env,
  NODE_ENV: 'test',
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3030',
  NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:3030/frontend-events'
};

delete env.__NEXT_PRIVATE_STANDALONE_CONFIG;

const child = spawn('npx', args, {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32'
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 1);
});
