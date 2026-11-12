import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const BARE_FETCH = /(?<![\w.$])fetch\(/;

function routeFiles(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) found.push(...routeFiles(full));
    else if (name === 'route.ts') found.push(full);
  }
  return found;
}

describe('every call to the backend goes through backendFetch', () => {
  const files = [...routeFiles(join(ROOT, 'app', 'api')), join(ROOT, 'lib', 'admin-proxy.ts')];

  it('finds the route files it is supposed to check', () => {
    expect(files.length).toBeGreaterThan(40);
  });

  it('has no plain fetch( left in any panel route or the shared proxy helper', () => {
    const offenders = files.filter((file) => BARE_FETCH.test(readFileSync(file, 'utf-8')));
    expect(offenders).toEqual([]);
  });
});
