'use client';

import React, { useState } from 'react';
import { useRoles } from '../hooks/useRoles';
import { PermissionGrid } from './PermissionGrid';
import StatusBadge from '@/components/shared/StatusBadge';
import PageHeader from '@/components/layout/PageHeader';
import { formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import { ROLE_COLORS } from '../types/role.types';

export function RolesView() {
  const { roles, adminUsers, loading, error, assignLoading, assignError, assign, clearAssignError } = useRoles();
  const [activeTab, setActiveTab] = useState<'roles' | 'users'>('roles');
  const [assigningUserId, setAssigningUserId] = useState<string | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState('');

  async function handleAssign(userId: string) {
    const success = await assign(userId, selectedRoleId);
    if (success) { setAssigningUserId(null); setSelectedRoleId(''); }
  }

  return (
    <div style={{ padding: '32px', maxWidth: '1100px' }}>
      <PageHeader title="Roles" description="Admin roles, permissions, and user assignments" />

      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '8px', padding: '4px', width: 'fit-content' }}>
        {(['roles', 'users'] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '7px 20px', borderRadius: '6px', fontSize: '13px', fontWeight: '500', cursor: 'pointer', border: 'none', background: activeTab === tab ? '#1e1e1e' : 'transparent', color: activeTab === tab ? COLORS.text : COLORS.textFaint }}>
            {tab === 'roles' ? `Roles (${roles.length})` : `Admin Users (${adminUsers.length})`}
          </button>
        ))}
      </div>

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      {loading ? (
        <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading…</div>
      ) : activeTab === 'roles' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {roles.map((role) => {
            const colors = ROLE_COLORS[role.name] ?? ROLE_COLORS.station_partner;
            const userCount = adminUsers.filter((u) => u.role_id === role.id).length;
            return (
              <div key={role.id} style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: '12px', overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: colors.color, flexShrink: 0 }} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>{role.name}</span>
                        {role.is_system && <span style={{ fontSize: '10px', color: COLORS.accent, background: '#071420', border: '1px solid #0a2a4a', borderRadius: '4px', padding: '1px 6px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>system</span>}
                      </div>
                      {role.description && <div style={{ fontSize: '12px', color: COLORS.textFaint, marginTop: '2px' }}>{role.description}</div>}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '18px', fontWeight: '700', color: colors.color }}>{userCount}</div>
                    <div style={{ fontSize: '11px', color: '#444' }}>user{userCount !== 1 ? 's' : ''}</div>
                  </div>
                </div>
                <div style={{ padding: '16px 20px' }}>
                  <div style={{ fontSize: '11px', color: '#444', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Permissions</div>
                  <PermissionGrid permissions={role.permissions} />
                </div>
                {userCount > 0 && (
                  <div style={{ padding: '0 20px 16px' }}>
                    <div style={{ fontSize: '11px', color: '#444', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Members</div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {adminUsers.filter((u) => u.role_id === role.id).map((u) => (
                        <div key={u.id} style={{ background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '6px', padding: '6px 12px' }}>
                          <div style={{ fontSize: '12px', color: '#ccc', fontWeight: '500' }}>{u.name}</div>
                          <div style={{ fontSize: '11px', color: '#444', marginTop: '1px' }}>{u.email}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: '12px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #1e1e1e' }}>
                {['Admin', 'Email', 'Current Role', 'Status', 'Last Login', 'Actions'].map((h) => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: '#444', fontWeight: '500', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {adminUsers.map((u) => {
                const colors = ROLE_COLORS[u.role_name] ?? ROLE_COLORS.station_partner;
                const isLocked = u.locked_until && new Date(u.locked_until) > new Date();
                const isAssigning = assigningUserId === u.id;
                return (
                  <React.Fragment key={u.id}>
                    <tr style={{ borderBottom: isAssigning ? 'none' : '1px solid #141414' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: '600', color: COLORS.text }}>{u.name}</div>
                      </td>
                      <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontSize: '12px' }}>{u.email}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '5px', fontSize: '11px', fontWeight: '600', color: colors.color, background: colors.bg, border: `1px solid ${colors.border}` }}>{u.role_name}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <StatusBadge status={isLocked ? 'cancelled' : u.status === 'active' ? 'active' : 'inactive'} label={isLocked ? 'locked' : u.status} />
                      </td>
                      <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontSize: '12px', whiteSpace: 'nowrap' }}>
                        {u.last_login_at ? formatDate(u.last_login_at) : 'Never'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <button onClick={() => { setAssigningUserId(isAssigning ? null : u.id); setSelectedRoleId(u.role_id); clearAssignError(); }}
                          style={{ background: isAssigning ? '#1e1e1e' : 'none', border: `1px solid ${COLORS.borderLight}`, borderRadius: '5px', color: '#aaa', fontSize: '11px', padding: '4px 10px', cursor: 'pointer' }}>
                          {isAssigning ? 'Cancel' : 'Change Role'}
                        </button>
                      </td>
                    </tr>
                    {isAssigning && (
                      <tr style={{ borderBottom: '1px solid #141414' }}>
                        <td colSpan={6} style={{ padding: '0 16px 14px' }}>
                          <div style={{ background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '8px', padding: '14px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '12px', color: COLORS.textFaint, flexShrink: 0 }}>Assign role:</span>
                            <select value={selectedRoleId} onChange={(e) => setSelectedRoleId(e.target.value)}
                              style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '6px 10px', outline: 'none', cursor: 'pointer', flex: 1, minWidth: '180px' }}>
                              <option value="">Select a role…</option>
                              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                            {assignError && <span style={{ fontSize: '12px', color: COLORS.dangerText }}>{assignError}</span>}
                            <button onClick={() => void handleAssign(u.id)} disabled={assignLoading || !selectedRoleId || selectedRoleId === u.role_id}
                              style={{ padding: '7px 16px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', background: assignLoading ? '#0a1420' : COLORS.accent, border: 'none', color: assignLoading ? COLORS.textFaint : COLORS.text, cursor: assignLoading || !selectedRoleId || selectedRoleId === u.role_id ? 'not-allowed' : 'pointer', opacity: selectedRoleId === u.role_id ? 0.4 : 1 }}>
                              {assignLoading ? 'Saving…' : 'Confirm'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
