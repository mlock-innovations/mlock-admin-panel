import { afterEach, describe, expect, it, vi } from 'vitest';
import { restoreAccountDeletion } from '../../features/users/api/users.api';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('restoreAccountDeletion', () => {
  it('posts the reason to the restore-deletion route of that user', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ userId: 'u1' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await restoreAccountDeletion('u1', 'Customer asked by phone');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/admin/users/u1/restore-deletion',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ reason: 'Customer asked by phone' }) }),
    );
  });

  it('throws the message the server sent when the restore is refused', async () => {
    const refused = new Response(JSON.stringify({ error: 'This account is not waiting for deletion' }), { status: 409 });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(refused));

    await expect(restoreAccountDeletion('u1', 'Customer asked by phone')).rejects.toThrow('This account is not waiting for deletion');
  });
});
