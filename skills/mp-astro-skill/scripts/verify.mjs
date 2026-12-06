#!/usr/bin/env node
// One verify command with token-cheap output: astro check → astro build → SEO check.
// Success prints one line. Failure prints only the error lines (capped), never the full build log.
// Usage: node verify.mjs [--urls migration/inventory.json] [--max 40]   (run in the project root)
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const here = dirname(fileURLToPath(import.meta.url));
const MAX = 40;

const run = (cmd, cmdArgs) => {
  const r = spawnSync(cmd, cmdArgs, { encoding: 'utf8', shell: process.platform === 'win32', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', FORCE_COLOR: '0' } });
  return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}`.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '') };
};

// Keep error lines plus two lines of context; drop progress, route lists and warnings.
const errorsOnly = (out) => {
  const lines = out.split('\n');
  const keep = new Set();
  lines.forEach((l, i) => { if (/error|failed|cannot|not found|unexpected|invalid|does not match/i.test(l) && !/0 errors/.test(l)) for (let j = i; j <= i + 2 && j < lines.length; j++) keep.add(j); });
  const picked = [...keep].map((i) => lines[i].trimEnd()).filter(Boolean);
  return (picked.length ? picked : lines.filter(Boolean).slice(-15)).slice(0, MAX).join('\n');
};

const check = run('npx', ['astro', 'check']);
if (!check.ok) { console.log(`✗ astro check failed\n${errorsOnly(check.out)}`); process.exit(1); }

const build = run('npx', ['astro', 'build']);
if (!build.ok) { console.log(`✗ astro build failed\n${errorsOnly(build.out)}`); process.exit(1); }
const pages = (build.out.match(/(\d+) page\(s\) built/) ?? [])[1];

const seo = run('node', [join(here, 'check-seo.mjs'), 'dist', ...args]);
if (!seo.ok) { console.log(`✓ check · ✓ build${pages ? ` (${pages} pages)` : ''} · ✗ SEO\n${seo.out.trim()}`); process.exit(1); }
console.log(`✓ astro check · ✓ build${pages ? ` (${pages} pages)` : ''} · ✓ SEO check`);
