#!/usr/bin/env node
// Copies static dashboard + Intelligence Report into .cf-pages/ and deploys.
// Pages Functions live in /functions at repo root (picked up from cwd).
// Usage: npm run deploy:cf
//
// Product deploy: set GB_API_BASE, SUPABASE_URL, SUPABASE_ANON_KEY (injected into client GB_CONFIG).

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { spawnSync } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.cf-pages');
const tokenFile = join(root, 'secrets', 'cloudflare-api-token.txt');

function loadToken() {
  if (process.env.CLOUDFLARE_API_TOKEN?.trim()) {
    return process.env.CLOUDFLARE_API_TOKEN.trim();
  }
  if (existsSync(tokenFile)) {
    const t = readFileSync(tokenFile, 'utf8').trim();
    if (t) return t;
  }
  return null;
}

const apiBase = String(process.env.GB_API_BASE || '').trim().replace(/\/$/, '');
const supabaseUrl = String(process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const supabaseAnonKey = String(process.env.SUPABASE_ANON_KEY || '').trim();
const productDeploy = Boolean(apiBase);

if (productDeploy) {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error(
      'Product Pages deploy requires GB_API_BASE, SUPABASE_URL, and SUPABASE_ANON_KEY in the environment.'
    );
    process.exit(1);
  }
}

const token = loadToken();
if (token) {
  process.env.CLOUDFLARE_API_TOKEN = token;
  console.log('Using CLOUDFLARE_API_TOKEN (env or secrets/cloudflare-api-token.txt).');
} else {
  console.log(
    'No CLOUDFLARE_API_TOKEN found — falling back to wrangler OAuth login (may fail in unattended runs).'
  );
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'data'), { recursive: true });

const dataPlaceholders = {
  'data/latest.json': JSON.stringify(
    { site: '', updatedAt: null, gsc: null, ga4: null, note: 'Connect API for live metrics.' },
    null,
    2
  ) + '\n',
  'data/audit.json': '{"issues":[],"summary":{"critical":0}}\n',
  'data/fixes.json': '{"items":[]}\n',
  'data/activity.json': '{"events":[]}\n',
  'data/goals.json': '{"goals":[]}\n',
  'data/engagements.json': '{"items":[]}\n',
  'data/tasks.json': '{"tasks":[]}\n',
  'data/team.json': '{"members":[]}\n',
  'data/gsc-issues.json': '{"issues":[]}\n',
  'data/internal-links.json': '{"links":[]}\n',
  'data/content-ideas.json': '{"ideas":[]}\n',
  'data/topic-trends.json': '{"trends":[]}\n',
};

const staticFiles = [
  ['index.html', 'index.html'],
  ['report.html', 'report.html'],
  ['ops.html', 'ops.html'],
  ['platform.html', 'platform.html'],
  ['tasks.html', 'tasks.html'],
  ['seo-work.html', 'seo-work.html'],
  ['login.html', 'login.html'],
  ['admin.html', 'admin.html'],
  ['onboarding.html', 'onboarding.html'],
  ['agents.html', 'agents.html'],
  ['ask.html', 'ask.html'],
  ['psi.html', 'psi.html'],
  ['assets/rts-report.css', 'assets/rts-report.css'],
  ['assets/site-nav.css', 'assets/site-nav.css'],
  ['assets/site-nav.js', 'assets/site-nav.js'],
  ['assets/table-sort.js', 'assets/table-sort.js'],
  ['assets/date-range.js', 'assets/date-range.js'],
  ['assets/platform.js', 'assets/platform.js'],
  ['assets/seo-work.js', 'assets/seo-work.js'],
  ['assets/live-api.js', 'assets/live-api.js'],
  ['assets/app-config.js', 'assets/app-config.js'],
  ['assets/ack.js', 'assets/ack.js'],
  ['data/latest.json', 'data/latest.json'],
  ['data/audit.json', 'data/audit.json'],
  ['data/fixes.json', 'data/fixes.json'],
  ['data/activity.json', 'data/activity.json'],
  ['data/goals.json', 'data/goals.json'],
  ['data/engagements.json', 'data/engagements.json'],
  ['data/tasks.json', 'data/tasks.json'],
  ['data/team.json', 'data/team.json'],
  ['data/gsc-issues.json', 'data/gsc-issues.json'],
  ['data/internal-links.json', 'data/internal-links.json'],
  ['data/content-ideas.json', 'data/content-ideas.json'],
  ['data/topic-trends.json', 'data/topic-trends.json'],
];

mkdirSync(join(out, 'assets'), { recursive: true });

const historyDir = join(root, 'data', 'history');
if (existsSync(historyDir) && !productDeploy) {
  mkdirSync(join(out, 'data', 'history'), { recursive: true });
  cpSync(historyDir, join(out, 'data', 'history'), { recursive: true });
} else if (productDeploy) {
  mkdirSync(join(out, 'data', 'history'), { recursive: true });
  writeFileSync(join(out, 'data', 'history', 'index.json'), '{"snapshots":[]}\n');
}

for (const [src, dest] of staticFiles) {
  const to = join(out, dest);
  if (src === 'assets/app-config.js') {
    const original = readFileSync(join(root, src), 'utf8');
    const injected =
      (productDeploy
        ? `window.GB_CONFIG = ${JSON.stringify({
            productName: 'SEO Board',
            supabaseUrl,
            supabaseAnonKey,
            apiBase,
          })};\n`
        : '') + original;
    writeFileSync(to, injected);
    continue;
  }
  if (productDeploy && src in dataPlaceholders) {
    writeFileSync(to, dataPlaceholders[src]);
    continue;
  }
  const from = join(root, src);
  if (!existsSync(from)) {
    console.warn('Skip missing file:', src);
    continue;
  }
  cpSync(from, to);
}

writeFileSync(
  join(out, '_headers'),
  `/*
  Cache-Control: public, max-age=60
/data/*
  Cache-Control: public, max-age=60, must-revalidate
/api/*
  Cache-Control: no-store
`
);

console.log('Staging static files in .cf-pages/ …');
if (productDeploy) {
  console.log('Product mode: demo data replaced with empty placeholders; GB_CONFIG injected.');
  console.log('Express API:', apiBase);
} else {
  console.log('Local/demo mode: shipping repo data/*.json (set GB_API_BASE for product deploy).');
}

const wranglerArgs = [
  '--yes',
  'wrangler',
  'pages',
  'deploy',
  out,
  `--project-name=${process.env.PAGES_PROJECT_NAME || 'seo-board'}`,
  '--commit-dirty=true',
];
if (productDeploy) {
  wranglerArgs.push('--var', `GB_API_BASE:${apiBase}`);
}

const result = spawnSync('npx', wranglerArgs, {
  stdio: 'inherit',
  shell: true,
  cwd: root,
  env: process.env,
});
process.exit(result.status ?? 1);