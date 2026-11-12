'use client';

import { useSyncExternalStore } from 'react';
import { ArrowLeft } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { resolveCanGoBack } from '@/utils/history';

// The part of the browser's Navigation API we use. It exists in Chrome-based browsers only.
interface NavigationApi {
  canGoBack: boolean;
  addEventListener: (type: 'currententrychange', listener: () => void) => void;
  removeEventListener: (type: 'currententrychange', listener: () => void) => void;
}

function readNavigation(): NavigationApi | undefined {
  return (window as unknown as { navigation?: NavigationApi }).navigation;
}

function subscribe(onChange: () => void): () => void {
  const navigation = readNavigation();
  navigation?.addEventListener('currententrychange', onChange);
  window.addEventListener('popstate', onChange);
  return () => {
    navigation?.removeEventListener('currententrychange', onChange);
    window.removeEventListener('popstate', onChange);
  };
}

function getSnapshot(): boolean {
  return resolveCanGoBack(readNavigation()?.canGoBack, window.history.length);
}

function getServerSnapshot(): boolean {
  return false;
}

// Goes back one step in the browser's history, the same stack as the browser's own Back button.
// Because pages keep their open slide-over in the URL, going back reopens it.
export function BackButton() {
  const router = useRouter();
  // Reading the path makes this re-render after every page change, which re-checks the history.
  usePathname();
  const canGoBack = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => router.back()}
      disabled={!canGoBack}
      aria-label="Go back"
      title="Go back"
    >
      <ArrowLeft aria-hidden="true" />
    </Button>
  );
}
