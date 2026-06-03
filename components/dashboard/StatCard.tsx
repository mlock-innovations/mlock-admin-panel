import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  sub?: string;
  icon: ReactNode;
  accent?: string;
}

export default function StatCard({ title, value, sub, icon, accent }: StatCardProps) {
  return (
    <Card style={{ background: '#161616', border: '1px solid #222' }}>
      <CardHeader style={{ paddingBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <CardTitle style={{ fontSize: '13px', fontWeight: '500', color: '#888' }}>
            {title}
          </CardTitle>
          <span style={{ color: accent ?? '#555' }}>{icon}</span>
        </div>
      </CardHeader>
      <CardContent>
        <div style={{ fontSize: '28px', fontWeight: '700', color: '#ffffff', letterSpacing: '-0.5px' }}>
          {value}
        </div>
        {sub && (
          <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>{sub}</div>
        )}
      </CardContent>
    </Card>
  );
}
