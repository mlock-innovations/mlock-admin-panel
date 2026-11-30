'use client';

import { useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import './sidebar.css';

interface SidebarSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function SidebarSearch({ value, onChange }: SidebarSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Cmd+K (Mac) or Ctrl+K (Windows/Linux) focuses the box from anywhere on the page.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="mlock-search">
      <Search size={15} className="mlock-search__icon" aria-hidden="true" />
      <input
        ref={inputRef}
        type="text"
        className="mlock-search__input"
        placeholder="Search pages"
        aria-label="Search pages"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onChange('');
            inputRef.current?.blur();
          }
        }}
      />
      <kbd className="mlock-search__hint" aria-hidden="true">⌘K</kbd>
    </div>
  );
}
