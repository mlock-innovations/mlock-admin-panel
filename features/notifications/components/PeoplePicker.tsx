'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Plus, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { fetchUsers } from '@/features/users/api/users.api';
import type { User } from '@/features/users/types/user.types';
import type { PickedUser } from '../lib/broadcast-form';

const MIN_QUERY_LENGTH = 2;
const RESULT_LIMIT = 8;
const DEBOUNCE_MS = 300;

type SearchStatus = 'idle' | 'loading' | 'ready' | 'failed';

interface PeoplePickerProps {
  selected: PickedUser[];
  onChange: (users: PickedUser[]) => void;
  max: number;
}

function displayName(user: User): string {
  return user.full_name.trim() || 'Unnamed user';
}

export default function PeoplePicker({ selected, onChange, max }: PeoplePickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const trimmed = query.trim();
  const tooShort = trimmed.length < MIN_QUERY_LENGTH;
  const atLimit = selected.length >= max;

  // Search after the person stops typing. A reply that arrives after a newer
  // search has started is ignored.
  useEffect(() => {
    if (trimmed.length < MIN_QUERY_LENGTH) return;
    const requestId = ++latestRequest.current;
    const timer = setTimeout(() => {
      fetchUsers({ search: trimmed, status: '', segment: '' }, 0, RESULT_LIMIT)
        .then((response) => {
          if (requestId !== latestRequest.current) return;
          setResults(response.data);
          setErrorMessage(null);
          setStatus('ready');
        })
        .catch((error: unknown) => {
          if (requestId !== latestRequest.current) return;
          setErrorMessage(error instanceof Error ? error.message : 'Could not search for people.');
          setStatus('failed');
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [trimmed]);

  function handleQueryChange(value: string) {
    setQuery(value);
    setStatus(value.trim().length >= MIN_QUERY_LENGTH ? 'loading' : 'idle');
  }

  function add(user: User) {
    if (atLimit || selected.some((picked) => picked.id === user.id)) return;
    onChange([...selected, { id: user.id, name: displayName(user), phone: user.phone_number }]);
  }

  function remove(id: string) {
    onChange(selected.filter((picked) => picked.id !== id));
  }

  const visibleResults = results.filter((user) => !selected.some((picked) => picked.id === user.id));

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder="Search by name or phone number"
          autoComplete="off"
          aria-label="Search for people"
          className="pl-9"
          disabled={atLimit}
        />
        {status === 'loading' && !tooShort && (
          <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>

      {atLimit && (
        <p className="text-xs text-muted-foreground">
          You have chosen the maximum of {max} people. Remove someone to add another.
        </p>
      )}

      {!atLimit && !tooShort && status === 'failed' && errorMessage && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      {!atLimit && !tooShort && status === 'ready' && visibleResults.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {results.length === 0
            ? `No people match \u201c${trimmed}\u201d.`
            : 'Everyone matching is already on your list.'}
        </p>
      )}

      {!atLimit && !tooShort && status === 'ready' && visibleResults.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
          {visibleResults.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                onClick={() => add(user)}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {displayName(user)}
                    {!user.is_active && (
                      <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                        Suspended
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{user.phone_number}</span>
                </span>
                <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Chosen people</span>
        <span>
          {selected.length} / {max}
        </span>
      </div>

      {selected.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
          Nobody chosen yet. Search above and select people to add them.
        </p>
      ) : (
        <ul className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
          {selected.map((person) => (
            <li key={person.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-foreground">{person.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{person.phone}</span>
              </span>
              <button
                type="button"
                onClick={() => remove(person.id)}
                aria-label={`Remove ${person.name}`}
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
