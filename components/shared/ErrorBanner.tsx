import { COLORS } from '@/utils/constants';

interface ErrorBannerProps {
  message: string;
}

export default function ErrorBanner({ message }: ErrorBannerProps) {
  return (
    <div style={{
      padding: '12px 16px', borderRadius: '8px',
      background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`,
      color: COLORS.dangerText, fontSize: '14px', marginBottom: '24px',
    }}>
      {message}
    </div>
  );
}
