import Sidebar from '@/components/layout/Sidebar';
import { ShellStatusProvider } from '@/components/layout/ShellStatus';
import TopBar from '@/components/layout/TopBar';
import PageAccessGate from '@/components/PageAccessGate';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ShellStatusProvider>
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        <Sidebar />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
          <TopBar />
          <main style={{
            flex: 1,
            overflowY: 'auto',
            background: 'var(--c-bg)',
          }}>
            <PageAccessGate>{children}</PageAccessGate>
          </main>
        </div>
      </div>
    </ShellStatusProvider>
  );
}
