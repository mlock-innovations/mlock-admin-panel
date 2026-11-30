export interface Notification {
  id: string;
  user_id: string;
  user_name: string | null;
  channel: string;
  title: string | null;
  body: string;
  status: string;
  read_at: string | null;
  sent_at: string | null;
  created_at: string;
  user_phone: string | null;
  reference_type: string | null;
  reference_id: string | null;
}

/** The filters of the History list. Empty text means "not set". */
export interface NotificationFilters {
  [key: string]: string;
  channel: string;
  status: string;
  fromDate: string;
  toDate: string;
  search: string;
}

export interface NotificationListResponse {
  data: Notification[];
  total: number;
}
