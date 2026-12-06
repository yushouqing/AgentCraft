import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(webRoot, '../..');

const sdkSrcDir = path.join(repoRoot, 'labs', 'packages', 'agent_lab_sdk', 'src', 'agent_lab_sdk');
const sdkOutDir = path.join(webRoot, 'public', 'pyodide-sdk');
fs.mkdirSync(sdkOutDir, { recursive: true });

const sdkFiles = {};
for (const entry of fs.readdirSync(sdkSrcDir)) {
  if (!entry.endsWith('.py')) continue;
  sdkFiles[entry] = fs.readFileSync(path.join(sdkSrcDir, entry), 'utf-8');
}

fs.writeFileSync(
  path.join(sdkOutDir, 'manifest.json'),
  JSON.stringify({ version: '0.1.0', files: sdkFiles }, null, 2),
  'utf-8'
);

const fixturesSrcDir = path.join(repoRoot, 'content', 'fixtures');
const fixturesOutDir = path.join(webRoot, 'public', 'fixtures');
fs.mkdirSync(fixturesOutDir, { recursive: true });

if (fs.existsSync(fixturesSrcDir)) {
  for (const entry of fs.readdirSync(fixturesSrcDir)) {
    if (!entry.endsWith('.json')) continue;
    fs.copyFileSync(path.join(fixturesSrcDir, entry), path.join(fixturesOutDir, entry));
  }
}

console.log(`[bundle-sdk] Bundled ${Object.keys(sdkFiles).length} SDK modules and synced fixtures.`);
