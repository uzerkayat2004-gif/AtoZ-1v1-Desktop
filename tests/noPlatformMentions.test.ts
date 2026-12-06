import { readdirSync, readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '..');
const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.css',
  '.html',
  '.md',
  '.txt',
  '.toml',
  '.jsonc',
]);
const SKIP_DIRS = new Set(['node_modules', 'dist', '.wrangler', '.git']);
const FORBIDDEN_TERM = new RegExp(`red${'dit'}`, 'i');

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (TEXT_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

describe('OpenGame Desktop build contains zero legacy platform references', () => {
  it('never mentions the legacy host in src, server, public, package.json, or README.md', () => {
    const targets = [
      ...collectFiles(resolve(ROOT, 'src')),
      ...collectFiles(resolve(ROOT, 'server')),
      ...collectFiles(resolve(ROOT, 'public')),
      resolve(ROOT, 'package.json'),
      resolve(ROOT, 'README.md'),
    ];
    const offending: string[] = [];
    for (const filePath of targets) {
      const content = readFileSync(filePath, 'utf8');
      if (FORBIDDEN_TERM.test(content)) {
        offending.push(filePath);
      }
    }
    expect(offending).toEqual([]);
  });
});
