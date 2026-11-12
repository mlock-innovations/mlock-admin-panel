import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import ToneTag from '@/components/shared/ToneTag';
import type { Tone } from '@/components/shared/tone';
import { formatDateOnly } from '@/utils/formatters';
import { inviteStatusLabel } from '../lib/invite-logic';
import { invitedByLabel, inviteTiming } from '../lib/invite-people';
import type { Invite, InviteStatus } from '../types/invite.types';
import type { Role } from '../types/role.types';
import { roleTone } from './admin-columns';

/** Blue while waiting, green once accepted, amber when it ran out, plain when revoked. */
export const INVITE_STATUS_TONE: Record<InviteStatus, Tone> = {
  pending: 'info',
  accepted: 'success',
  expired: 'warning',
  revoked: 'neutral',
};

/** The columns of the Invitations table. `onOpen` runs when a row or its View button is pressed. */
export function buildInviteColumns(roles: readonly Role[], onOpen: (invite: Invite) => void): DataTableColumn<Invite>[] {
  return [
    {
      key: 'invitation',
      header: 'Invitation',
      className: 'py-3',
      render: (invite) => (
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-foreground">
            {invite.email.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="max-w-xs truncate text-[15px] font-semibold text-foreground">{invite.email}</div>
            <div className="mt-0.5 max-w-xs truncate text-[13px] text-muted-foreground">{invitedByLabel(invite)}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      className: 'py-3',
      render: (invite) => (
        <ToneTag tone={roleTone(roles.find((role) => role.id === invite.role_id))}>{invite.role_name ?? 'Unknown role'}</ToneTag>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'py-3',
      render: (invite) => <ToneTag tone={INVITE_STATUS_TONE[invite.status]}>{inviteStatusLabel(invite.status)}</ToneTag>,
    },
    {
      key: 'timing',
      header: 'Timing',
      className: 'py-3',
      render: (invite) => {
        const timing = inviteTiming(invite, new Date(), formatDateOnly);
        return (
          <div className="whitespace-nowrap text-xs">
            <div className="text-foreground">{timing.main}</div>
            <div className="mt-0.5 text-muted-foreground">{timing.sub}</div>
          </div>
        );
      },
    },
    {
      key: 'open',
      header: '',
      align: 'right',
      className: 'w-24 py-3 pr-4',
      render: (invite) => <RowViewButton ariaLabel={`View invitation for ${invite.email}`} onView={() => onOpen(invite)} />,
    },
  ];
}
