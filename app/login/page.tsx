'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { QRCodeSVG } from 'qrcode.react';

type Step = 'password' | 'mfa-verify' | 'mfa-enroll' | 'backup-codes';

export default function LoginPage() {
  const [step, setStep] = useState<Step>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [enrollSecret, setEnrollSecret] = useState('');
  const [enrollUri, setEnrollUri] = useState('');
  const [secretCopied, setSecretCopied] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Login failed');
        return;
      }

      if (data.enrolled) {
        setStep('mfa-verify');
        return;
      }

      // Not enrolled yet - start enrollment immediately so the admin sees
      // their setup key right away instead of an extra click.
      const enrollRes = await fetch('/api/auth/mfa/enroll', { method: 'POST' });
      const enrollData = await enrollRes.json();
      if (!enrollRes.ok) {
        setError(enrollData.error ?? 'Could not start MFA enrollment');
        return;
      }
      setEnrollSecret(enrollData.data.secret);
      setEnrollUri(enrollData.data.otpauthUri);
      setStep('mfa-enroll');
    } catch {
      setError('Network error — is the admin service running?');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Invalid code');
        return;
      }

      window.location.href = '/dashboard';
    } catch {
      setError('Network error — is the admin service running?');
    } finally {
      setLoading(false);
    }
  }

  async function handleEnrollConfirmSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/mfa/enroll/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Invalid code');
        return;
      }

      setBackupCodes(data.backupCodes ?? []);
      if (!data.sessionStarted) {
        setInfo(data.message ?? 'MFA enrolled - please log in again');
      }
      setStep('backup-codes');
    } catch {
      setError('Network error — is the admin service running?');
    } finally {
      setLoading(false);
    }
  }

  function handleBackupCodesAcknowledged() {
    if (info) {
      // Session never started (rare) - send them back to log in for real.
      setStep('password');
      setPassword('');
      setCode('');
      setError('');
      setInfo('');
      return;
    }
    window.location.href = '/dashboard';
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0a0a0a',
    }}>
      <Card style={{ width: '100%', maxWidth: '420px', margin: '0 16px' }}>
        <CardHeader style={{ textAlign: 'center', paddingBottom: '8px' }}>
          <div style={{
            fontSize: '28px',
            fontWeight: '700',
            letterSpacing: '-0.5px',
            marginBottom: '4px',
            color: '#ffffff',
          }}>
            MLock Admin
          </div>
          {step === 'password' && (
            <>
              <CardTitle style={{ fontSize: '18px', fontWeight: '500' }}>Sign in to continue</CardTitle>
              <CardDescription>Internal operations dashboard — authorised personnel only</CardDescription>
            </>
          )}
          {step === 'mfa-verify' && (
            <>
              <CardTitle style={{ fontSize: '18px', fontWeight: '500' }}>Enter your authenticator code</CardTitle>
              <CardDescription>6-digit code from your authenticator app, or a backup code</CardDescription>
            </>
          )}
          {step === 'mfa-enroll' && (
            <>
              <CardTitle style={{ fontSize: '18px', fontWeight: '500' }}>Set up two-factor authentication</CardTitle>
              <CardDescription>Required for this account — add it to your authenticator app</CardDescription>
            </>
          )}
          {step === 'backup-codes' && (
            <>
              <CardTitle style={{ fontSize: '18px', fontWeight: '500' }}>Save your backup codes</CardTitle>
              <CardDescription>Each code works once, if you ever lose your authenticator app</CardDescription>
            </>
          )}
        </CardHeader>
        <CardContent>
          {step === 'password' && (
            <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@mlock.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
              {error && <ErrorBox message={error} />}
              <Button type="submit" disabled={loading} style={{ width: '100%', marginTop: '4px' }}>
                {loading ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
          )}

          {step === 'mfa-verify' && (
            <form onSubmit={handleVerifySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <Label htmlFor="code">Code</Label>
                <Input
                  id="code"
                  type="text"
                  inputMode="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  autoComplete="one-time-code"
                  autoFocus
                />
              </div>
              {error && <ErrorBox message={error} />}
              <Button type="submit" disabled={loading} style={{ width: '100%', marginTop: '4px' }}>
                {loading ? 'Verifying...' : 'Verify'}
              </Button>
            </form>
          )}

          {step === 'mfa-enroll' && (
            <form onSubmit={handleEnrollConfirmSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ fontSize: '14px', color: '#c9c9c9', lineHeight: 1.5 }}>
                Scan this QR code with your authenticator app (Google Authenticator, Authy, 1Password, etc.). If you cannot scan it, enter the key below as a manual entry. Then type the 6-digit code the app shows.
              </div>
              {enrollUri && (
                <div
                  role="img"
                  aria-label="QR code for your authenticator app"
                  style={{ alignSelf: 'center', background: '#ffffff', padding: '12px', borderRadius: '8px' }}
                >
                  <QRCodeSVG value={enrollUri} size={192} level="M" bgColor="#ffffff" fgColor="#000000" />
                </div>
              )}
              <div style={{
                padding: '12px 14px',
                borderRadius: '8px',
                background: '#141414',
                border: '1px solid #2a2a2a',
                fontFamily: 'monospace',
                fontSize: '13px',
                wordBreak: 'break-all',
                color: '#e8e8e8',
              }}>
                {enrollSecret}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(enrollSecret);
                    setSecretCopied(true);
                    setTimeout(() => setSecretCopied(false), 2000);
                  } catch {
                    setSecretCopied(false);
                  }
                }}
                style={{ width: '100%' }}
              >
                {secretCopied ? 'Copied' : 'Copy key'}
              </Button>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <Label htmlFor="enroll-code">Code from your authenticator app</Label>
                <Input
                  id="enroll-code"
                  type="text"
                  inputMode="numeric"
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  autoComplete="one-time-code"
                  autoFocus
                />
              </div>
              {error && <ErrorBox message={error} />}
              <Button type="submit" disabled={loading} style={{ width: '100%', marginTop: '4px' }}>
                {loading ? 'Confirming...' : 'Confirm and enable MFA'}
              </Button>
            </form>
          )}

          {step === 'backup-codes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ fontSize: '14px', color: '#c9c9c9' }}>
                These are shown once. Store them somewhere safe — each one works only a single time if you lose access to your authenticator app.
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
                padding: '14px',
                borderRadius: '8px',
                background: '#141414',
                border: '1px solid #2a2a2a',
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#e8e8e8',
              }}>
                {backupCodes.map((c) => <div key={c}>{c}</div>)}
              </div>
              {info && <div style={{ fontSize: '13px', color: '#e0b04a' }}>{info}</div>}
              <Button type="button" onClick={handleBackupCodesAcknowledged} style={{ width: '100%' }}>
                {info ? 'Back to login' : "I've saved these codes"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div style={{
      padding: '10px 14px',
      borderRadius: '8px',
      background: '#2a0a0a',
      border: '1px solid #5a1a1a',
      color: '#ff6b6b',
      fontSize: '14px',
    }}>
      {message}
    </div>
  );
}
