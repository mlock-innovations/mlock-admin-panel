import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CONFIG = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8');
const IMG_LINES = CONFIG.split('\n').filter((line) => line.includes('img-src'));

describe('station photo CSP', () => {
  it('has exactly one img-src rule', () => {
    expect(IMG_LINES).toHaveLength(1);
  });
  it('allows Cloudinary photos, once', () => {
    expect(IMG_LINES[0].split('https://res.cloudinary.com').length - 1).toBe(1);
  });
  it('does not open images to every host', () => {
    expect(IMG_LINES[0]).not.toMatch(/(\s)https:(\s|"|')/);
    expect(IMG_LINES[0]).not.toContain('*');
  });
});
