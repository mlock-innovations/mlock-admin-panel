import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AdminProvider } from '@/lib/admin-context';
import { TooltipProvider } from '@/components/ui/tooltip';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'MLock Admin',
  description: 'MLock internal operations dashboard',
  robots: 'noindex, nofollow',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className} style={{ margin: 0, background: '#0a0a0a', color: '#ffffff' }}>
        <AdminProvider>
          <TooltipProvider>
            {children}
          </TooltipProvider>
        </AdminProvider>
      </body>
    </html>
  );
}
