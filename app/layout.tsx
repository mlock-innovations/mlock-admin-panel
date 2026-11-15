import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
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
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={inter.className} style={{ margin: 0, background: 'var(--c-bg)', color: 'var(--c-text)' }}>
        <AdminProvider>
          <TooltipProvider>
            {children}
          </TooltipProvider>
        </AdminProvider>
      </body>
    </html>
  );
}
