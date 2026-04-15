const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

function decodeDoubleQuoted(value) {
  return value
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const text = fs.readFileSync(filePath, 'utf8');
  const lines = text.split(/\r?\n/);
  const values = {};

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }

    const key = match[1];
    let value = match[2] ?? '';

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      const quote = value[0];
      value = value.slice(1, -1);
      if (quote === '"') {
        value = decodeDoubleQuoted(value);
      }
    } else {
      const commentIndex = value.indexOf(' #');
      if (commentIndex >= 0) {
        value = value.slice(0, commentIndex);
      }
      value = value.trim();
    }

    values[key] = value;
  }

  return values;
}

function buildEnv() {
  const root = process.cwd();
  const envFiles = [
    path.join(root, '.env'),
    path.join(root, '.env.local'),
    path.join(root, 'apps', '.env'),
    path.join(root, 'apps', '.env.local')
  ];

  const merged = { ...process.env };
  for (const filePath of envFiles) {
    const parsed = parseEnvFile(filePath);
    for (const [key, value] of Object.entries(parsed)) {
      if (merged[key] === undefined) {
        merged[key] = value;
      }
    }
  }

  return merged;
}

function main() {
  const forwarded = process.argv.slice(2);
  const command = forwarded[0] ?? 'pnpm';
  const args = forwarded.length > 0 ? forwarded.slice(1) : ['-r', '--parallel', 'dev'];
  const useShell = process.platform === 'win32' && command.toLowerCase() === 'pnpm';
  const executable = command;

  const child = spawn(executable, args, {
    stdio: 'inherit',
    shell: useShell,
    env: buildEnv()
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });

  child.on('error', (error) => {
    console.error('[dev-with-env] failed to spawn process:', error);
    process.exit(1);
  });
}

main();
