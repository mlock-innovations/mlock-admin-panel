'use client';

import StatusBadge from '@/components/shared/StatusBadge';
import EmptyState from '@/components/shared/EmptyState';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface HardwareAlert {
  id: string;
  alert_type: string;
  severity: string;
  message: string;
  is_acknowledged: boolean;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
  station_name: string;
  station_city: string;
  locker_number: string | null;
}

interface HardwareCommand {
  id: string;
  command_type: string;
  status: string;
  initiated_by: string;
  retry_count: number;
  failure_reason: string | null;
  sent_at: string | null;
  acknowledged_at: string | null;
  executed_at: string | null;
  created_at: string;
  station_name: string;
  locker_number: string;
}

interface HardwareViewProps {
  alerts: HardwareAlert[];
  commands: HardwareCommand[];
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

const SEVERITY_MAP: Record<string, 'critical' | 'warning' | 'active'> = {
  critical: 'critical',
  high: 'critical',
  medium: 'warning',
  low: 'active',
};

const CMD_STATUS_MAP: Record<string, 'active' | 'completed' | 'cancelled' | 'pending'> = {
  executed: 'completed',
  acknowledged: 'active',
  sent: 'pending',
  pending: 'pending',
  failed: 'cancelled',
  timeout: 'cancelled',
};

export default function HardwareView({ alerts, commands }: HardwareViewProps) {
  const unacknowledged = alerts.filter((a) => !a.is_acknowledged);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <Card style={{ background: '#161616', border: '1px solid #222' }}>
        <CardHeader>
          <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>
            Hardware Alerts
            {unacknowledged.length > 0 && (
              <span style={{
                marginLeft: '10px', fontSize: '12px', fontWeight: '500',
                background: '#2a0a0a', color: '#ff6b6b',
                border: '1px solid #5a1a1a', borderRadius: '4px',
                padding: '2px 8px',
              }}>
                {unacknowledged.length} unacknowledged
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent style={{ padding: '0' }}>
          {alerts.length === 0 ? (
            <EmptyState
              title="No hardware alerts"
              description="All systems healthy"
              icon={<ShieldAlert size={28} />}
            />
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #222' }}>
                  {['Station', 'Type', 'Severity', 'Message', 'Created', 'Status'].map((h) => (
                    <th key={h} style={{
                      padding: '10px 12px', textAlign: 'left',
                      color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                    <td style={{ padding: '12px', color: '#aaa' }}>
                      <div>{a.station_name}</div>
                      {a.locker_number && (
                        <div style={{ fontSize: '11px', color: '#555' }}>Locker {a.locker_number}</div>
                      )}
                    </td>
                    <td style={{ padding: '12px', color: '#aaa', fontFamily: 'monospace', fontSize: '11px' }}>
                      {a.alert_type}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <StatusBadge status={SEVERITY_MAP[a.severity] ?? 'warning'} label={a.severity} />
                    </td>
                    <td style={{ padding: '12px', color: '#888', fontSize: '12px', maxWidth: '240px' }}>
                      {a.message}
                    </td>
                    <td style={{ padding: '12px', color: '#555', whiteSpace: 'nowrap', fontSize: '12px' }}>
                      {formatDate(a.created_at)}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <StatusBadge
                        status={a.is_acknowledged ? 'completed' : 'critical'}
                        label={a.is_acknowledged ? 'acknowledged' : 'open'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card style={{ background: '#161616', border: '1px solid #222' }}>
        <CardHeader>
          <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>
            Recent Commands
          </CardTitle>
        </CardHeader>
        <CardContent style={{ padding: '0' }}>
          {commands.length === 0 ? (
            <EmptyState title="No commands sent yet" description="Remote locker commands will appear here" />
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #222' }}>
                  {['Station / Locker', 'Command', 'Initiated By', 'Sent', 'Executed', 'Status'].map((h) => (
                    <th key={h} style={{
                      padding: '10px 12px', textAlign: 'left',
                      color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {commands.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                    <td style={{ padding: '12px', color: '#aaa' }}>
                      <div>{c.station_name}</div>
                      <div style={{ fontSize: '11px', color: '#555' }}>Locker {c.locker_number}</div>
                    </td>
                    <td style={{ padding: '12px', color: '#fff', fontFamily: 'monospace', fontSize: '12px' }}>
                      {c.command_type}
                    </td>
                    <td style={{ padding: '12px', color: '#aaa', fontSize: '12px' }}>{c.initiated_by}</td>
                    <td style={{ padding: '12px', color: '#555', fontSize: '12px', whiteSpace: 'nowrap' }}>
                      {formatDate(c.sent_at)}
                    </td>
                    <td style={{ padding: '12px', color: '#555', fontSize: '12px', whiteSpace: 'nowrap' }}>
                      {formatDate(c.executed_at)}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <StatusBadge status={CMD_STATUS_MAP[c.status] ?? 'inactive'} label={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
