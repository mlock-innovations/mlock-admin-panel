'use client';

import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { readInviteToken } from '@/lib/security/invite-token';
import { PASSWORD_MIN_LENGTH, validateNewAccount } from '@/lib/security/password-policy';

type Stage = 'reading' | 'missing' | 'form' | 'done';

export default function AcceptInvitePage() {
  const tokenRef = useRef<string | null>(null);
  const [stage, setStage] = useState<Stage>('reading');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // In development React runs this effect twice; the second run would find the address already cleaned.
    if (tokenRef.current !== null) return;
    const token = readInviteToken(window.location.hash);
    // Remove the token from the address bar and the browser history entry.
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
    tokenRef.current = token;
    setStage(token ? 'form' : 'missing');
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');
    const problem = validateNewAccount({ name, password, confirm });
    if (problem) {
      setError(problem);
      return;
    }
    const token = tokenRef.current;
    if (!token) {
      setStage('missing');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, name: name.trim(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not create your account. Please try again.');
        return;
      }
      setPassword('');
      setConfirm('');
      tokenRef.current = null;
      setStage('done');
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <Card style={{ width: '100%', maxWidth: '420px' }}>
        {stage === 'reading' && (
          <CardHeader>
            <CardTitle>MLock Admin</CardTitle>
            <CardDescription>Checking your invitation…</CardDescription>
          </CardHeader>
        )}

        {stage === 'missing' && (
          <>
            <CardHeader>
              <CardTitle>This invitation link is not complete</CardTitle>
              <CardDescription>
                Open the link from your invitation email again. If it still does not work, ask the person who invited you to send a new invitation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button type="button" variant="outline" onClick={() => { window.location.href = '/login'; }}>
                Go to sign in
              </Button>
            </CardContent>
          </>
        )}

        {stage === 'form' && (
          <>
            <CardHeader>
              <CardTitle>Create your account</CardTitle>
              <CardDescription>
                Choose your name and a password. After this you will connect an authenticator app on your phone.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" autoComplete="name" maxLength={255} value={name} disabled={loading} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <Label htmlFor="new-password">Password</Label>
                  <Input id="new-password" type="password" autoComplete="new-password" value={password} disabled={loading} onChange={(e) => setPassword(e.target.value)} required />
                  <span style={{ fontSize: '12px', color: '#888' }}>At least {PASSWORD_MIN_LENGTH} characters. A long phrase works well.</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <Label htmlFor="confirm-password">Type the password again</Label>
                  <Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} disabled={loading} onChange={(e) => setConfirm(e.target.value)} required />
                </div>
                {error && <div role="alert" style={{ fontSize: '13px', color: '#ff6b6b' }}>{error}</div>}
                <Button type="submit" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</Button>
              </form>
            </CardContent>
          </>
        )}

        {stage === 'done' && (
          <>
            <CardHeader>
              <CardTitle>Account created</CardTitle>
              <CardDescription>
                Sign in with your email and the password you just chose. You will then be shown a QR code to connect an authenticator app (such as Google Authenticator or Microsoft Authenticator), and backup codes to keep somewhere safe.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button type="button" onClick={() => { window.location.href = '/login'; }}>Go to sign in</Button>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}
