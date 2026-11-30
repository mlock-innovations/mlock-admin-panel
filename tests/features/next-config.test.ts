import { describe, expect, it } from 'vitest';
import nextConfig from '@/next.config';

// Two settings the kiosk video depends on. Both fail quietly if they are wrong, so they are pinned by a test:
// without media-src the browser refuses to play the video, and without the larger body limit a big upload is cut short.

async function contentSecurityPolicy(): Promise<string> {
  const rules = (await nextConfig.headers?.()) ?? [];
  const header = rules.flatMap((rule) => rule.headers).find((h) => h.key === 'Content-Security-Policy');
  return header?.value ?? '';
}

/** The sources a directive allows, or null when the policy does not mention it. */
function sourcesOf(policy: string, name: string): string[] | null {
  const found = policy.split('; ').find((part) => part === name || part.startsWith(name + ' '));
  return found === undefined ? null : found.split(' ').slice(1);
}

describe('the content security policy', () => {
  it('lets a video play from the panel itself, from a file just chosen, and from Cloudinary', async () => {
    expect(sourcesOf(await contentSecurityPolicy(), 'media-src')).toEqual(["'self'", 'blob:', 'https://res.cloudinary.com']);
  });

  it('keeps showing pictures from the panel, from chosen files and from Cloudinary', async () => {
    const images = sourcesOf(await contentSecurityPolicy(), 'img-src');
    expect(images).toContain("'self'");
    expect(images).toContain('blob:');
    expect(images).toContain('https://res.cloudinary.com');
  });

  it('still allows nothing else by default', async () => {
    expect(sourcesOf(await contentSecurityPolicy(), 'default-src')).toEqual(["'self'"]);
    expect(sourcesOf(await contentSecurityPolicy(), 'frame-ancestors')).toEqual(["'none'"]);
  });
});

describe('the size of a request the middleware passes on', () => {
  it('is raised above the 50 MB video limit, so a big upload arrives whole', () => {
    expect(nextConfig.experimental?.middlewareClientMaxBodySize).toBe('55mb');
  });
});
