import type { CataloguedResource, RolePermissions } from '../lib/role-editor';

export interface Role {
  id: string;
  name: string;
  description: string | null;
  permissions: Record<string, string[] | boolean>;
  is_system: boolean;
  created_at: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role_id: string;
  role_name: string;
  status: string;
  last_login_at: string | null;
  failed_login_count: number;
  locked_until: string | null;
  mfa_enabled: boolean;
}

export const ROLE_COLORS: Record<string, { color: string; bg: string; border: string }> = {
  superadmin:         { color: '#bf5af2', bg: '#140720', border: '#3a1a4a' },
  operations_manager: { color: '#0071e3', bg: '#071420', border: '#0a2a4a' },
  customer_support:   { color: '#30d158', bg: '#071407', border: '#1a3a1a' },
  finance:            { color: '#ff9f0a', bg: '#141000', border: '#3a2800' },
  marketing:          { color: '#ff6b6b', bg: '#140707', border: '#3a1a1a' },
  station_partner:    { color: '#aaa',    bg: '#141414', border: '#2a2a2a' },
};

/** What the role editor sends when a role is created. */
export interface RoleInput {
  name: string;
  description?: string;
  permissions: RolePermissions;
}

/** The areas and actions the backend enforces, served by GET /api/admin/roles/catalogue. */
export interface PermissionCatalogue {
  resources: CataloguedResource[];
}
