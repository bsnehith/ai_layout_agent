/**
 * Frees the server port before `npm run dev` (fixes EADDRINUSE on Windows).
 */
import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadPort() {
  const envPath = join(__dirname, '..', '.env');
  if (existsSync(envPath)) {
    const match = readFileSync(envPath, 'utf8').match(/^PORT=(\d+)/m);
    if (match) return Number(match[1]);
  }
  return Number(process.env.PORT) || 3000;
}

function freePortWindows(port) {
  let freed = false;
  try {
    const out = execSync(`netstat -ano | findstr :${port}`, {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const pids = new Set();
    for (const line of out.split('\n')) {
      if (!line.includes('LISTENING')) continue;
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && /^\d+$/.test(pid) && pid !== '0') pids.add(pid);
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
        console.log(`[free-port] Stopped PID ${pid} on port ${port}`);
        freed = true;
      } catch {
        /* process may have already exited */
      }
    }
  } catch {
    /* findstr returns exit 1 when no matches */
  }
  if (!freed) {
    console.log(`[free-port] Port ${port} is free`);
  }
}

function freePortUnix(port) {
  try {
    execSync(`lsof -ti:${port} | xargs -r kill -9`, {
      stdio: 'inherit',
      shell: true,
    });
    console.log(`[free-port] Freed port ${port}`);
  } catch {
    console.log(`[free-port] Port ${port} is free`);
  }
}

const port = loadPort();
// Also clear 3001 for old configs
const extraPorts = port === 3000 ? [3001] : [];

if (process.platform === 'win32') {
  freePortWindows(port);
  for (const p of extraPorts) freePortWindows(p);
} else {
  freePortUnix(port);
  for (const p of extraPorts) freePortUnix(p);
}
