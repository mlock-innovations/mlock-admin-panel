import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function routeFiles(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) found.push(...routeFiles(full));
    else if (name === 'route.ts') found.push(full);
  }
  return found;
}

interface CookieCall {
  file: string;
  block: string;
}

function collectCookieCalls(): CookieCall[] {
  const calls: CookieCall[] = [];
  for (const file of routeFiles(join(process.cwd(), 'app', 'api', 'auth'))) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/\.cookies\.set\([\s\S]*?\}\);/g)) {
      calls.push({ file, block: match[0] });
    }
  }
  return calls;
}

describe('auth cookie policy', () => {
  const calls = collectCookieCalls();

  it('finds the cookie-setting calls (login, mfa verify, enroll confirm)', () => {
    expect(calls.length).toBeGreaterThanOrEqual(3);
  });

  it('every auth cookie is httpOnly, SameSite=strict and Secure in production', () => {
    for (const call of calls) {
      expect(call.block, call.file).toContain('httpOnly: true');
      expect(call.block, call.file).toContain("sameSite: 'strict'");
      expect(call.block, call.file).toContain("secure: process.env.NODE_ENV === 'production'");
    }
  });
});
