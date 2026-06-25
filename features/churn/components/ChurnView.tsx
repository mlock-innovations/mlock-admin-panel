'use client';

import { useState } from 'react';
import { RefreshCw, UserX, Wallet, CreditCard } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { useChurn } from '../hooks/useChurn';
import { formatRupees, formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';

type Tab = 'one-time' | 'dormant' | 'dropoffs';

const TAB_CONFIG: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'one-time',  label: 'One-Time Users',      icon: <UserX size={14} /> },
  { id: 'dormant',   label: 'Dormant Wallets',      icon: <Wallet size={14} /> },
  { id: 'dropoffs',  label: 'Payment Dropoffs',     icon: <CreditCard size={14} /> },
];

export function ChurnView() {
  const { oneTimeUsers, dormantWalletUsers, paymentDropoffs, loading, error, refresh } = useChurn();
  const [activeTab, setActiveTab] = useState<Tab>('one-time');

  const counts: Record<Tab, number> = {
    'one-time': oneTimeUsers.length,
    'dormant':  dormantWalletUsers.length,
    'dropoffs': paymentDropoffs.length,
  };

  const headerActions = (
    <button
      onClick={refresh}
      style={{
        display: 'flex', alignItems: 'center', gap: '6px',
        padding: '6px 12px', borderRadius: '6px',
        background: '#1e1e1e', border: `1px solid ${COLORS.border}`,
        color: COLORS.textMuted, fontSize: '13px', cursor: 'pointer',
      }}
    >
      <RefreshCw size={13} /> Refresh
    </button>
  );

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Churn Signals"
        description="Users at risk of dropping off — review and take action"
        actions={headerActions}
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && (
        <>
          {/* Tab bar */}
          <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '0' }}>
            {TAB_CONFIG.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '8px 16px', borderRadius: '6px 6px 0 0',
                  background: activeTab === tab.id ? COLORS.card : 'transparent',
                  border: `1px solid ${activeTab === tab.id ? COLORS.border : 'transparent'}`,
                  borderBottom: activeTab === tab.id ? `1px solid ${COLORS.card}` : 'transparent',
                  color: activeTab === tab.id ? COLORS.text : COLORS.textMuted,
                  fontSize: '13px', fontWeight: '500', cursor: 'pointer',
                  marginBottom: '-1px',
                }}
              >
                <span style={{ color: activeTab === tab.id ? COLORS.accent : COLORS.textFaint }}>{tab.icon}</span>
                {tab.label}
                <span style={{
                  marginLeft: '4px', padding: '1px 6px', borderRadius: '10px',
                  background: counts[tab.id] > 0 ? '#2a1a00' : '#1a1a1a',
                  color: counts[tab.id] > 0 ? COLORS.warning : COLORS.textFaint,
                  fontSize: '11px', fontWeight: '600',
                }}>
                  {counts[tab.id]}
                </span>
              </button>
            ))}
          </div>

          {/* One-time users tab */}
          {activeTab === 'one-time' && (
            <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
              <CardHeader>
                <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>
                  One-Time Users
                </CardTitle>
                <div style={{ fontSize: '12px', color: COLORS.textFaint, marginTop: '4px' }}>
                  Users who completed exactly one booking and never returned.
                </div>
              </CardHeader>
              <CardContent>
                {oneTimeUsers.length === 0 ? (
                  <div style={{ color: COLORS.textFaint, fontSize: '13px' }}>No one-time users found.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                    <div style={{
                      display: 'grid', gridTemplateColumns: '1fr 160px 120px 80px',
                      padding: '6px 12px', fontSize: '11px', color: COLORS.textFaint,
                      textTransform: 'uppercase', letterSpacing: '0.5px',
                    }}>
                      <span>User</span><span>Station</span><span>Amount</span><span>Days ago</span>
                    </div>
                    {oneTimeUsers.map((u) => (
                      <div key={u.user_id} style={{
                        display: 'grid', gridTemplateColumns: '1fr 160px 120px 80px',
                        padding: '10px 12px', borderRadius: '6px',
                        background: '#111', border: `1px solid ${COLORS.border}`,
                        alignItems: 'center',
                      }}>
                        <div>
                          <div style={{ fontSize: '13px', color: COLORS.text, fontWeight: '500' }}>{u.full_name}</div>
                          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{u.phone_number}</div>
                        </div>
                        <div style={{ fontSize: '12px', color: COLORS.textMuted }}>{u.station_name}</div>
                        <div style={{ fontSize: '13px', color: COLORS.text }}>{formatRupees(u.final_amount_paise)}</div>
                        <div style={{ fontSize: '13px', color: COLORS.warning, fontWeight: '600' }}>{u.days_since_booking}d</div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Dormant wallets tab */}
          {activeTab === 'dormant' && (
            <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
              <CardHeader>
                <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>
                  Dormant Wallet Users
                </CardTitle>
                <div style={{ fontSize: '12px', color: COLORS.textFaint, marginTop: '4px' }}>
                  Users with wallet balance but no booking in the last 30 days.
                </div>
              </CardHeader>
              <CardContent>
                {dormantWalletUsers.length === 0 ? (
                  <div style={{ color: COLORS.textFaint, fontSize: '13px' }}>No dormant wallet users found.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                    <div style={{
                      display: 'grid', gridTemplateColumns: '1fr 140px 100px',
                      padding: '6px 12px', fontSize: '11px', color: COLORS.textFaint,
                      textTransform: 'uppercase', letterSpacing: '0.5px',
                    }}>
                      <span>User</span><span>Balance</span><span>Last booking</span>
                    </div>
                    {dormantWalletUsers.map((u) => (
                      <div key={u.user_id} style={{
                        display: 'grid', gridTemplateColumns: '1fr 140px 100px',
                        padding: '10px 12px', borderRadius: '6px',
                        background: '#111', border: `1px solid ${COLORS.border}`,
                        alignItems: 'center',
                      }}>
                        <div>
                          <div style={{ fontSize: '13px', color: COLORS.text, fontWeight: '500' }}>{u.full_name}</div>
                          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{u.phone_number}</div>
                        </div>
                        <div style={{ fontSize: '13px', color: COLORS.success, fontWeight: '600' }}>{formatRupees(u.balance_paise)}</div>
                        <div style={{ fontSize: '12px', color: COLORS.textMuted }}>
                          {u.last_booking_date ? `${u.days_inactive}d ago` : 'Never'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Payment dropoffs tab */}
          {activeTab === 'dropoffs' && (
            <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
              <CardHeader>
                <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>
                  Payment Dropoffs
                </CardTitle>
                <div style={{ fontSize: '12px', color: COLORS.textFaint, marginTop: '4px' }}>
                  Users whose payment failed in the last 30 days — they tried to book but could not complete.
                </div>
              </CardHeader>
              <CardContent>
                {paymentDropoffs.length === 0 ? (
                  <div style={{ color: COLORS.textFaint, fontSize: '13px' }}>No payment dropoffs found.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                    <div style={{
                      display: 'grid', gridTemplateColumns: '1fr 160px 100px 1fr',
                      padding: '6px 12px', fontSize: '11px', color: COLORS.textFaint,
                      textTransform: 'uppercase', letterSpacing: '0.5px',
                    }}>
                      <span>User</span><span>Station</span><span>Amount</span><span>Failed at</span>
                    </div>
                    {paymentDropoffs.map((u, idx) => (
                      <div key={`${u.user_id}-${idx}`} style={{
                        display: 'grid', gridTemplateColumns: '1fr 160px 100px 1fr',
                        padding: '10px 12px', borderRadius: '6px',
                        background: '#111', border: `1px solid ${COLORS.border}`,
                        alignItems: 'center',
                      }}>
                        <div>
                          <div style={{ fontSize: '13px', color: COLORS.text, fontWeight: '500' }}>{u.full_name}</div>
                          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{u.phone_number}</div>
                        </div>
                        <div style={{ fontSize: '12px', color: COLORS.textMuted }}>{u.station_name}</div>
                        <div style={{ fontSize: '13px', color: COLORS.text }}>{formatRupees(u.amount_paise)}</div>
                        <div>
                          <div style={{ fontSize: '12px', color: COLORS.textMuted }}>{formatDate(u.failed_at)}</div>
                          {u.failure_reason && (
                            <div style={{ fontSize: '11px', color: '#ff453a', marginTop: '2px' }}>{u.failure_reason}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
