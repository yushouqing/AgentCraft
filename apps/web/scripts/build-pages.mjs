import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const webRoot = process.cwd();
const apiDir = path.join(webRoot, 'src', 'app', 'api');
const backupDir = path.join(webRoot, '.api-backup-for-pages');
const outDir = path.join(webRoot, 'out');

function run(cmd, extraEnv = {}) {
  execSync(cmd, {
    cwd: webRoot,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

// Recover cleanly if a previous interrupted run left .api-backup-for-pages behind
if (!fs.existsSync(apiDir) && fs.existsSync(backupDir)) {
  fs.renameSync(backupDir, apiDir);
}

const hadApi = fs.existsSync(apiDir);
try {
  run('pnpm run prepare:assets');

  if (hadApi) {
    fs.renameSync(apiDir, backupDir);
  }

  run('pnpm exec next build', {
    GITHUB_PAGES: 'true',
    NEXT_PUBLIC_STATIC_EXPORT: 'true',
  });

  if (fs.existsSync(outDir)) {
    fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
    console.log('[build:pages] Generated static GitHub Pages bundle in apps/web/out (with .nojekyll).');
  }
} finally {
  if (hadApi && !fs.existsSync(apiDir) && fs.existsSync(backupDir)) {
    fs.renameSync(backupDir, apiDir);
  }
}
