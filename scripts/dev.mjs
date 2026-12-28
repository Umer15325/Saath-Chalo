import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

// Translates common host/port flags (e.g. --host / --host= / --port / --port=)
// into Next.js CLI flags (-H / -p) so container runners that append Vite-style
// flags can start `next dev` cleanly without failing on unknown option `--host`.
const args = process.argv.slice(2);
let host = process.env.HOST || '0.0.0.0';
let port = process.env.PORT || '3000';

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if ((arg === '--host' || arg === '--hostname' || arg === '-H') && args[i + 1]) {
    host = args[++i];
  } else if (arg.startsWith('--host=')) {
    host = arg.slice('--host='.length);
  } else if (arg.startsWith('--hostname=')) {
    host = arg.slice('--hostname='.length);
  } else if ((arg === '--port' || arg === '-p') && args[i + 1]) {
    port = args[++i];
  } else if (arg.startsWith('--port=')) {
    port = arg.slice('--port='.length);
  }
}

const require = createRequire(import.meta.url);
const nextBin = require.resolve('next/dist/bin/next');

const child = spawn(process.execPath, [nextBin, 'dev', '-H', host, '-p', port], {
  stdio: 'inherit',
  env: process.env,
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (!child.killed) {
      child.kill(signal);
    }
  });
}

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
