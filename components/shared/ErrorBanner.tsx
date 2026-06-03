interface ErrorBannerProps {
  message: string;
}

export default function ErrorBanner({ message }: ErrorBannerProps) {
  return (
    <div style={{
      padding: '12px 16px', borderRadius: '8px',
      background: '#2a0a0a', border: '1px solid #5a1a1a',
      color: '#ff6b6b', fontSize: '14px', marginBottom: '24px',
    }}>
      {message}
    </div>
  );
}
