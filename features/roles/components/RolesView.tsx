'use client';

import { Plus, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import DataTable from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import PageContainer from '@/components/layout/PageContainer';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAdmin } from '@/lib/admin-context';
import { permissionsAllow } from '@/lib/page-access';
import { paginate } from '@/lib/paginate';
import { useCatalogue } from '../hooks/useCatalogue';
import { useInvites } from '../hooks/useInvites';
import { useRoles } from '../hooks/useRoles';
import { adminFilterCounts, filterAdmins, sortAdmins, type AdminFilter } from '../lib/admin-people';
import { filterInvites, inviteFilterCounts, sortInvites, type InviteFilter } from '../lib/invite-people';
import { filterRolesByKind, roleFilterCounts, type RoleFilter } from '../lib/role-chips';
import { adminsOnRole } from '../lib/role-detail';
import { asRolePermissions } from '../lib/role-draft';
import { adminsPerRole, filterRoles, overviewStats, sortRoles } from '../lib/roles-overview';
import { AdminDetailPanel } from './AdminDetailPanel';
import { AdminsFilterBar } from './AdminsFilterBar';
import { InviteDetailPanel } from './InviteDetailPanel';
import { InvitesFilterBar } from './InvitesFilterBar';
import { NewInvitePanel } from './NewInvitePanel';
import { NewRolePanel } from './NewRolePanel';
import { RoleDetailPanel } from './RoleDetailPanel';
import { RolesFilterBar } from './RolesFilterBar';
import { RolesSummaryStrip } from './RolesSummaryStrip';
import { SavedNotice } from './SavedNotice';
import { buildAdminColumns } from './admin-columns';
import { buildInviteColumns } from './invite-columns';
import { buildRoleColumns } from './roles-columns';

// Seven roles per page, so the table, its pager and its footer fit on one screen.
const ROLES_PAGE_SIZE = 7;
const ADMINS_PAGE_SIZE = 7;
const INVITES_PAGE_SIZE = 7;
const TAB_TRIGGER_CLASS = 'flex-none px-3';

type TabKey = 'roles' | 'users' | 'invites';

export function RolesView() {
  const { admin } = useAdmin();
  const { roles, adminUsers, loading, error, refresh } = useRoles();
  const catalogue = useCatalogue();
  // Anyone who may read or change invitations sees the Invites tab. Only those who may change them get its buttons.
  const canManageInvites = permissionsAllow(admin?.permissions ?? {}, 'invites', 'write');
  const canSeeInvites = canManageInvites || permissionsAllow(admin?.permissions ?? {}, 'invites', 'read');
  const { invites, loading: invitesLoading, error: invitesError, refresh: refreshInvites } = useInvites(canSeeInvites);
  const [tab, setTab] = useState<TabKey>('roles');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RoleFilter>('all');
  const [page, setPage] = useState(1);
  // The open role is kept as an id, so the panel always shows the latest data after a refresh.
  const [openRoleId, setOpenRoleId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const stats = useMemo(() => overviewStats(roles, adminUsers, canSeeInvites ? invites : []), [roles, adminUsers, invites, canSeeInvites]);
  const counts = useMemo(() => adminsPerRole(adminUsers), [adminUsers]);
  const kindCounts = useMemo(() => roleFilterCounts(roles), [roles]);
  const visible = useMemo(() => filterRoles(filterRolesByKind(sortRoles(roles), filter), query), [roles, filter, query]);
  const slice = paginate(visible, page, ROLES_PAGE_SIZE);
  const columns = useMemo(() => buildRoleColumns(counts, catalogue.resources, (role) => setOpenRoleId(role.id)), [counts, catalogue.resources]);
  const openRole = roles.find((role) => role.id === openRoleId) ?? null;
  // The signed-in admin's own permissions, cleaned, so the editor never offers more than they hold.
  const actor = useMemo(() => asRolePermissions(admin?.permissions), [admin?.permissions]);
  const canCreateRoles = permissionsAllow(admin?.permissions ?? {}, 'roles', 'write');
  const [creatingRole, setCreatingRole] = useState(false);

  const [adminFilter, setAdminFilter] = useState<AdminFilter>('all');
  const [adminQuery, setAdminQuery] = useState('');
  const [adminPage, setAdminPage] = useState(1);
  // The open admin is kept as an id, so the panel always shows the latest data after a refresh.
  const [openAdminId, setOpenAdminId] = useState<string | null>(null);
  const adminCounts = useMemo(() => adminFilterCounts(adminUsers, roles), [adminUsers, roles]);
  const visibleAdmins = useMemo(() => sortAdmins(filterAdmins(adminUsers, roles, adminFilter, adminQuery)), [adminUsers, roles, adminFilter, adminQuery]);
  const adminSlice = paginate(visibleAdmins, adminPage, ADMINS_PAGE_SIZE);
  const adminColumns = useMemo(() => buildAdminColumns(roles, (person) => setOpenAdminId(person.id)), [roles]);
  const openAdmin = adminUsers.find((person) => person.id === openAdminId) ?? null;

  const [inviteFilter, setInviteFilter] = useState<InviteFilter>('all');
  const [inviteQuery, setInviteQuery] = useState('');
  const [invitePage, setInvitePage] = useState(1);
  // The open invitation is kept as an id, so the panel always shows the latest data after a refresh.
  const [openInviteId, setOpenInviteId] = useState<string | null>(null);
  const [invitingAdmin, setInvitingAdmin] = useState(false);
  const inviteCounts = useMemo(() => inviteFilterCounts(invites), [invites]);
  const visibleInvites = useMemo(() => sortInvites(filterInvites(invites, inviteFilter, inviteQuery)), [invites, inviteFilter, inviteQuery]);
  const inviteSlice = paginate(visibleInvites, invitePage, INVITES_PAGE_SIZE);
  const inviteColumns = useMemo(() => buildInviteColumns(roles, (invite) => setOpenInviteId(invite.id)), [roles]);
  const openInvite = invites.find((invite) => invite.id === openInviteId) ?? null;

  function changeAdminFilter(next: AdminFilter) {
    setAdminFilter(next);
    setAdminPage(1);
  }

  function changeAdminQuery(next: string) {
    setAdminQuery(next);
    setAdminPage(1);
  }

  function clearAdminFilters() {
    setAdminFilter('all');
    setAdminQuery('');
    setAdminPage(1);
  }
  function changeInviteFilter(next: InviteFilter) {
    setInviteFilter(next);
    setInvitePage(1);
  }

  function changeInviteQuery(next: string) {
    setInviteQuery(next);
    setInvitePage(1);
  }

  function clearInviteFilters() {
    setInviteFilter('all');
    setInviteQuery('');
    setInvitePage(1);
  }

  const otherRoleNames = openRole ? roles.filter((role) => role.id !== openRole.id).map((role) => role.name) : [];

  // Reloads everything this page shows: roles, admins, the list of areas and the invitations.
  function refreshAll() {
    void Promise.all([refresh(), catalogue.refresh(), canSeeInvites ? refreshInvites() : Promise.resolve()]);
  }

  // Any change to the search goes back to the first page, so you are never left on an empty page.
  function changeQuery(next: string) {
    setQuery(next);
    setPage(1);
  }

  function changeFilter(next: RoleFilter) {
    setFilter(next);
    setPage(1);
  }

  function clearFilters() {
    setFilter('all');
    setQuery('');
    setPage(1);
  }

  // The first load failed, so there is nothing to show yet.
  if (error !== '' && roles.length === 0 && adminUsers.length === 0) {
    return (
      <PageContainer>
        <h1 className="sr-only">Roles and access</h1>
        <ErrorBanner message={error} />
        <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
          Try again
        </Button>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Roles and access</h1>

      {error ? <ErrorBanner message={error} /> : null}

      {notice ? <SavedNotice message={notice} onDismiss={() => setNotice('')} /> : null}

      <div className="mb-6">
        <RolesSummaryStrip stats={stats} loading={loading} showInvites={canSeeInvites} />
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as TabKey)}>
        <div className="mb-4 flex items-center justify-between gap-3">
        <TabsList variant="line">
          <TabsTrigger value="roles" className={TAB_TRIGGER_CLASS}>
            Roles{loading ? '' : ` (${roles.length})`}
          </TabsTrigger>
          <TabsTrigger value="users" className={TAB_TRIGGER_CLASS}>
            Admin users{loading ? '' : ` (${adminUsers.length})`}
          </TabsTrigger>
          {canSeeInvites ? (
            <TabsTrigger value="invites" className={TAB_TRIGGER_CLASS}>
              Invites{loading ? '' : ` (${stats.pendingInvites})`}
            </TabsTrigger>
          ) : null}
        </TabsList>
        <div className="flex items-center gap-2">
          {tab === 'invites' && canManageInvites ? (
            <Button type="button" size="sm" onClick={() => setInvitingAdmin(true)} disabled={loading || catalogue.resources.length === 0}>
              <Plus aria-hidden="true" className="size-4" />
              Invite admin
            </Button>
          ) : null}
          {tab === 'roles' && canCreateRoles ? (
            <Button type="button" size="sm" onClick={() => setCreatingRole(true)} disabled={loading || catalogue.resources.length === 0}>
              <Plus aria-hidden="true" className="size-4" />
              New role
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="sm" onClick={refreshAll} disabled={loading}>
            <RefreshCw aria-hidden="true" className={loading ? 'size-4 animate-spin' : 'size-4'} />
            Refresh
          </Button>
        </div>
        </div>

        <TabsContent value="roles">
          <TableCard>
            <RolesFilterBar counts={kindCounts} filter={filter} query={query} onFilterChange={changeFilter} onQueryChange={changeQuery} onClear={clearFilters} />

            {loading ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2, 3].map((row) => (
                  <Skeleton key={row} className="h-12 w-full" />
                ))}
              </div>
            ) : roles.length === 0 ? (
              <EmptyState title="No roles yet" description="Roles you create appear here." />
            ) : visible.length === 0 ? (
              <EmptyState title="No roles match" description="Try a different filter or search." />
            ) : (
              <DataTable
                ariaLabel="Roles"
                columns={columns}
                rows={slice.items}
                rowKey={(role) => role.id}
                selectedKey={openRoleId}
                onRowClick={(role) => setOpenRoleId(role.id)}
              />
            )}

            <Pagination page={slice.page} pageCount={slice.pageCount} from={slice.from} to={slice.to} total={slice.total} onPageChange={setPage} itemLabel="roles" />
          </TableCard>
        </TabsContent>

        <TabsContent value="users">
          <TableCard>
            <AdminsFilterBar
              counts={adminCounts}
              filter={adminFilter}
              query={adminQuery}
              onFilterChange={changeAdminFilter}
              onQueryChange={changeAdminQuery}
              onClear={clearAdminFilters}
            />

            {loading ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2, 3].map((row) => (
                  <Skeleton key={row} className="h-12 w-full" />
                ))}
              </div>
            ) : adminUsers.length === 0 ? (
              <EmptyState title="No admin users yet" description="Admins you invite appear here." />
            ) : visibleAdmins.length === 0 ? (
              <EmptyState title="No admins match" description="Try a different filter or search." />
            ) : (
              <DataTable
                ariaLabel="Admin users"
                columns={adminColumns}
                rows={adminSlice.items}
                rowKey={(person) => person.id}
                selectedKey={openAdminId}
                onRowClick={(person) => setOpenAdminId(person.id)}
              />
            )}

            <Pagination
              page={adminSlice.page}
              pageCount={adminSlice.pageCount}
              from={adminSlice.from}
              to={adminSlice.to}
              total={adminSlice.total}
              onPageChange={setAdminPage}
              itemLabel="admins"
            />
          </TableCard>
        </TabsContent>

        {canSeeInvites ? (
          <TabsContent value="invites">
            {invitesError ? <ErrorBanner message={invitesError} /> : null}

            <TableCard>
              <InvitesFilterBar
                counts={inviteCounts}
                filter={inviteFilter}
                query={inviteQuery}
                onFilterChange={changeInviteFilter}
                onQueryChange={changeInviteQuery}
                onClear={clearInviteFilters}
              />

              {invitesLoading ? (
                <div className="space-y-3 p-4">
                  {[0, 1, 2, 3].map((row) => (
                    <Skeleton key={row} className="h-12 w-full" />
                  ))}
                </div>
              ) : invites.length === 0 ? (
                invitesError ? (
                  <EmptyState title="Could not load invitations" description="Press Refresh to try again." />
                ) : (
                  <EmptyState
                    title="No invitations yet"
                    description={canManageInvites ? 'Choose Invite admin to send the first one.' : 'Invitations that are sent appear here.'}
                  />
                )
              ) : visibleInvites.length === 0 ? (
                <EmptyState title="No invitations match" description="Try a different filter or search." />
              ) : (
                <DataTable
                  ariaLabel="Invitations"
                  columns={inviteColumns}
                  rows={inviteSlice.items}
                  rowKey={(invite) => invite.id}
                  selectedKey={openInviteId}
                  onRowClick={(invite) => setOpenInviteId(invite.id)}
                />
              )}

              <Pagination
                page={inviteSlice.page}
                pageCount={inviteSlice.pageCount}
                from={inviteSlice.from}
                to={inviteSlice.to}
                total={inviteSlice.total}
                onPageChange={setInvitePage}
                itemLabel="invitations"
              />
            </TableCard>
          </TabsContent>
        ) : null}
      </Tabs>

      {creatingRole ? (
        <NewRolePanel
          catalogue={catalogue.resources}
          actor={actor}
          otherNames={roles.map((role) => role.name)}
          onChanged={refresh}
          onCreated={(message) => {
            setCreatingRole(false);
            setNotice(message);
          }}
          onClose={() => setCreatingRole(false)}
        />
      ) : null}

      {openAdmin ? (
        <AdminDetailPanel
          key={openAdmin.id}
          person={openAdmin}
          roles={roles}
          catalogue={catalogue.resources}
          actor={actor}
          actorId={admin?.adminId ?? ''}
          onChanged={refresh}
          onDone={(message) => {
            setOpenAdminId(null);
            setNotice(message);
          }}
          onClose={() => setOpenAdminId(null)}
        />
      ) : null}

      {invitingAdmin ? (
        <NewInvitePanel
          roles={roles}
          catalogue={catalogue.resources}
          actor={actor}
          invites={invites}
          admins={adminUsers}
          onChanged={refreshInvites}
          onSent={(message) => {
            setInvitingAdmin(false);
            setNotice(message);
          }}
          onClose={() => setInvitingAdmin(false)}
        />
      ) : null}

      {openInvite ? (
        <InviteDetailPanel
          key={openInvite.id}
          invite={openInvite}
          roles={roles}
          catalogue={catalogue.resources}
          actor={actor}
          canManage={canManageInvites}
          onChanged={refreshInvites}
          onDone={(message) => {
            setOpenInviteId(null);
            setNotice(message);
          }}
          onClose={() => setOpenInviteId(null)}
        />
      ) : null}

      {openRole ? (
        <RoleDetailPanel
          key={openRole.id + (catalogue.resources.length > 0 ? ':ready' : ':loading')}
          role={openRole}
          catalogue={catalogue.resources}
          admins={adminsOnRole(adminUsers, openRole.id)}
          actor={actor}
          otherNames={otherRoleNames}
          onChanged={refresh}
          onSaved={(message) => {
            setOpenRoleId(null);
            setNotice(message);
          }}
          onClose={() => setOpenRoleId(null)}
        />
      ) : null}
    </PageContainer>
  );
}
