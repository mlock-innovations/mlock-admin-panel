'use client';

import Link from 'next/link';
import { ChevronDown, LogOut, User } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { initialsOf } from '../initials';
import './topbar.css';

interface ProfileMenuProps {
  name: string;
  role: string;
  onLogout: () => void;
}

export function ProfileMenu({ name, role, onLogout }: ProfileMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="mlock-profile-btn" aria-label="Account menu">
          <span className="mlock-topbar__avatar" aria-hidden="true">{initialsOf(name)}</span>
          <span className="mlock-profile-btn__text">
            <span className="mlock-profile-btn__name" style={{ display: 'block' }}>{name}</span>
            <span className="mlock-profile-btn__role" style={{ display: 'block' }}>{role}</span>
          </span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuLabel>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-text)' }}>{name}</div>
          <div style={{ fontSize: 12, fontWeight: 400, color: 'var(--c-text-faint)' }}>{role}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">
            <User aria-hidden="true" />
            My account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onLogout}>
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
