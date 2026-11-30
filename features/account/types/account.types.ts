export interface ActivityEntry {
  id: string;
  action: string;
  entityType: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}
