import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { TILE_URL_TEMPLATE } from '@/lib/map-config';

describe('map tiles and the Content-Security-Policy', () => {
  it('allows the tile host in img-src, and only as an image source', () => {
    const origin = new URL(TILE_URL_TEMPLATE).origin;
    const config = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8');
    const imgLine = config.split('\n').find((line) => line.includes('img-src'));
    expect(imgLine).toBeDefined();
    expect(imgLine).toContain(origin);
    const lines = config.split('\n').filter((line) => line.includes(origin));
    expect(lines).toHaveLength(1);
  });
});
