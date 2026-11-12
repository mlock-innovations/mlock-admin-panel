'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { TAB_PARAM, readChoice, withParams } from '@/utils/url-state';

// Keeps the selected tab in the URL so a refresh reopens the same tab.
// Changing tab replaces the current history entry, so Back does not step
// through tabs. The default tab is left out of the URL.
// The page using this hook must be wrapped in <Suspense>.
export function useUrlTab<T extends string>(allowed: readonly T[], fallback: T): [T, (tab: T) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const tab = readChoice(searchParams.get(TAB_PARAM), allowed, fallback);

  const setTab = useCallback(
    (next: T) => {
      router.replace(withParams(pathname, search, { [TAB_PARAM]: next === fallback ? null : next }), { scroll: false });
    },
    [router, pathname, search, fallback],
  );

  return [tab, setTab];
}
