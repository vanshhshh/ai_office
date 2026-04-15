#!/usr/bin/env node

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const nextBin = require.resolve('next/dist/bin/next');
const rootEnvPath = path.resolve(__dirname, '../../../.env');
if (typeof process.loadEnvFile === 'function' && fs.existsSync(rootEnvPath)) {
  process.loadEnvFile(rootEnvPath);
}

const env = { ...process.env };

if (args[0] === 'build') {
  env.NODE_ENV = 'production';
}
if (args[0] === 'dev') {
  env.NODE_ENV = 'development';
}

// Some shells inject a standalone config payload that overrides next.config.*
// and breaks local multi-app monorepo builds.
delete env.__NEXT_PRIVATE_STANDALONE_CONFIG;

if (env.NEXT_DEPLOYMENT_ID === '') {
  delete env.NEXT_DEPLOYMENT_ID;
}

const child = spawn(process.execPath, [nextBin, ...args], {
  stdio: 'inherit',
  env
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 1);
});
