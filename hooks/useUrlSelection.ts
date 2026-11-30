'use client';

import { useCallback, useEffect, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { OPEN_QUERY_PARAM, readOpenId } from '@/utils/entity-links';
import { TAB_PARAM, withParams } from '@/utils/url-state';

interface UrlSelection {
  /** The id in the `open` URL parameter, or null when nothing is open. */
  selectedId: string | null;
  /** Opens a record. Adds a history entry, so Back closes it. */
  select: (id: string) => void;
  /** Closes the open record. Calling it again before the URL changes does nothing. */
  clear: () => void;
}

// Keeps "which record is open" in the URL, so a refresh keeps the slide-over
// open and the browser's Back button returns to it after visiting another page.
// The page using this hook must be wrapped in <Suspense>.
export function useUrlSelection(): UrlSelection {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const selectedId = readOpenId(searchParams.get(OPEN_QUERY_PARAM));
  // True when this page opened the record itself, so closing can simply go Back.
  const openedHere = useRef(false);
  // True from the moment we start closing until the URL has changed, so a
  // second close request (a success handler plus the sheet's own close) is ignored.
  const closing = useRef(false);

  useEffect(() => {
    closing.current = false;
  }, [selectedId]);

  const select = useCallback(
    (id: string) => {
      openedHere.current = true;
      router.push(withParams(pathname, search, { [OPEN_QUERY_PARAM]: id }), { scroll: false });
    },
    [router, pathname, search],
  );

  const clear = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (openedHere.current) {
      openedHere.current = false;
      router.back();
      return;
    }
    router.replace(withParams(pathname, search, { [OPEN_QUERY_PARAM]: null, [TAB_PARAM]: null }), { scroll: false });
  }, [router, pathname, search]);

  return { selectedId, select, clear };
}
