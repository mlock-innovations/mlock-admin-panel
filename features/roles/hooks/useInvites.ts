'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchInvites, sendInvite, revokeInvite, resendInvite } from '../api/people.api';
import type { Invite } from '../types/invite.types';

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

export function useInvites(enabled = true) {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async (showSpinner: boolean) => {
    if (showSpinner) setLoading(true);
    try {
      setInvites(await fetchInvites());
    } catch (err) {
      setError(messageOf(err, 'Failed to load invitations'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (enabled) void load(true); }, [load, enabled]);

  const send = useCallback(async (email: string, roleId: string): Promise<boolean> => {
    setSending(true);
    setError('');
    setNotice('');
    try {
      await sendInvite(email, roleId);
      setNotice(`Invitation sent to ${email.trim()}.`);
      await load(false);
      return true;
    } catch (err) {
      setError(messageOf(err, 'Failed to send the invitation'));
      return false;
    } finally {
      setSending(false);
    }
  }, [load]);

  const runOnInvite = useCallback(async (inviteId: string, action: (id: string) => Promise<void>, done: string) => {
    setBusyId(inviteId);
    setError('');
    setNotice('');
    try {
      await action(inviteId);
      setNotice(done);
      await load(false);
    } catch (err) {
      setError(messageOf(err, 'That action failed'));
    } finally {
      setBusyId(null);
    }
  }, [load]);

  const revoke = useCallback((inviteId: string) => runOnInvite(inviteId, revokeInvite, 'Invitation revoked.'), [runOnInvite]);
  const resend = useCallback((inviteId: string) => runOnInvite(inviteId, resendInvite, 'Invitation sent again.'), [runOnInvite]);

  return {
    invites, loading, error, notice, busyId, sending,
    send, revoke, resend,
    clearMessages: () => { setError(''); setNotice(''); },
    refresh: () => load(true),
  };
}
