#!/usr/bin/env node
/**
 * Clone-path health check for SEO Board product.
 * Does not invent secrets — only verifies presence and API reachability.
 */
import { existsSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = join(root, 'server', '.env');

const required = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'CRON_SECRET',
];
const recommended = ['ANTHROPIC_API_KEY', 'GOOGLE_PAGESPEED_API_KEY', 'PUBLIC_APP_URL'];

function loadEnv() {
  const map = { ...process.env };
  if (!existsSync(envPath)) return map;
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !map[m[1]]) map[m[1]] = m[2];
  }
  return map;
}

const env = loadEnv();
const missing = required.filter((k) => !env[k] || String(env[k]).startsWith('YOUR_'));
const weak = recommended.filter((k) => !env[k] || String(env[k]).startsWith('YOUR_'));

console.log('SEO Board bootstrap');
console.log('- migrations: apply supabase/migrations/*.sql including 0006_agents.sql and 0007_agent_departments.sql');
console.log('- playwright: npm run playwright:install');
console.log('- start API: npm start');
console.log('- UI: configure assets/app-config.js then open agents.html');

if (missing.length) {
  console.log('\nMissing required env in server/.env:');
  for (const k of missing) console.log('  - ' + k);
  process.exitCode = 1;
} else {
  console.log('\nRequired env: ok');
}
if (weak.length) {
  console.log('Recommended env missing (org vault can override later):');
  for (const k of weak) console.log('  - ' + k);
}

const base = env.PUBLIC_API_URL || `http://127.0.0.1:${env.PORT || 8787}`;
try {
  const res = await fetch(`${base.replace(/\/$/, '')}/api/health`);
  const body = await res.json();
  console.log(`\nHealth ${base}/api/health →`, res.status, body.ok ? 'ok' : body);
} catch (err) {
  console.log(`\nHealth check skipped/failed (${base}):`, String(err.message || err));
  console.log('Start the API and re-run: node scripts/bootstrap-product.mjs');
}
