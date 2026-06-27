'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Search } from 'lucide-react';
import { fetchUsers } from '@/features/users/api/users.api';
import type { User } from '@/features/users/types/user.types';
import { COLORS } from '@/utils/constants';

interface UserSearchInputProps {
  selectedUserIds: string[];
  onChange: (userIds: string[]) => void;
}

export function UserSearchInput({ selectedUserIds, onChange }: UserSearchInputProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const search = useCallback(async (q: string) => {
    if (q.trim().length < 2) { setResults([]); setOpen(false); return; }
    setLoading(true);
    try {
      const res = await fetchUsers({ search: q }, 0, 8);
      setResults(res.data ?? []);
      setOpen(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { void search(query); }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, search]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function selectUser(user: User) {
    if (selectedUserIds.includes(user.id)) return;
    const newUsers = [...selectedUsers, user];
    setSelectedUsers(newUsers);
    onChange(newUsers.map((u) => u.id));
    setQuery('');
    setResults([]);
    setOpen(false);
  }

  function removeUser(userId: string) {
    const newUsers = selectedUsers.filter((u) => u.id !== userId);
    setSelectedUsers(newUsers);
    onChange(newUsers.map((u) => u.id));
  }

  const inputStyle = {
    width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`,
    borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 10px 8px 32px',
    outline: 'none', boxSizing: 'border-box' as const, fontFamily: 'inherit',
  };

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {/* Selected user tags */}
      {selectedUsers.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
          {selectedUsers.map((u) => (
            <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#0a1420', border: `1px solid ${COLORS.accent}`, borderRadius: '20px', padding: '4px 10px 4px 12px', fontSize: '12px', color: COLORS.text }}>
              <span style={{ fontWeight: '500' }}>{u.full_name || u.phone_number}</span>
              <button onClick={() => removeUser(u.id)} style={{ background: 'none', border: 'none', color: COLORS.textFaint, cursor: 'pointer', padding: '0', display: 'flex', alignItems: 'center' }}>
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Search input */}
      <div style={{ position: 'relative' }}>
        <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: COLORS.textFaint, pointerEvents: 'none' }} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          placeholder="Search by name, phone, or email…"
          style={inputStyle}
        />
        {loading && (
          <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '11px', color: COLORS.textFaint }}>…</span>
        )}
      </div>

      {/* Dropdown results */}
      {open && results.length > 0 && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100, background: '#111', border: `1px solid ${COLORS.border}`, borderRadius: '8px', marginTop: '4px', overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
          {results.filter((u) => !selectedUserIds.includes(u.id)).map((u) => (
            <div
              key={u.id}
              onClick={() => selectUser(u)}
              style={{ padding: '10px 14px', cursor: 'pointer', borderBottom: `1px solid #1a1a1a`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = '#1a1a1a'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
            >
              <div>
                <div style={{ fontSize: '13px', fontWeight: '500', color: COLORS.text }}>{u.full_name || '—'}</div>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{u.phone_number}{u.email ? ` · ${u.email}` : ''}</div>
              </div>
              <div style={{ fontSize: '11px', color: COLORS.textFaint, flexShrink: 0 }}>{u.total_bookings} bookings</div>
            </div>
          ))}
        </div>
      )}

      {open && results.length === 0 && query.trim().length >= 2 && !loading && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100, background: '#111', border: `1px solid ${COLORS.border}`, borderRadius: '8px', marginTop: '4px', padding: '12px 14px', fontSize: '13px', color: COLORS.textFaint }}>
          No users found for "{query}"
        </div>
      )}
    </div>
  );
}
