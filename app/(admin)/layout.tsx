import AdminSidebar from '@/components/AdminSidebar';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <AdminSidebar />
      <main style={{
        flex: 1,
        overflowY: 'auto',
        background: '#0a0a0a',
      }}>
        {children}
      </main>
    </div>
  );
}
