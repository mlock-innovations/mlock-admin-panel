export interface AppFaq {
  id: string;
  questionEn: string;
  answerEn: string;
  questionHi: string | null;
  answerHi: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  support_phone: string;
  support_email: string;
  whatsapp_number: string;
  instagram_url: string;
  youtube_url: string;
  linkedin_url: string;
  terms_url: string;
  privacy_url: string;
  wallet_terms_url: string;
  website_url: string;
}

// Empty string means "not set". With no minimum set, nobody is blocked.
export interface VersionPolicy {
  minVersion: string;
  latestVersion: string;
  playStoreUrl: string;
}

export interface AppContent {
  faqs: AppFaq[];
  settings: AppSettings;
  versionPolicy: VersionPolicy;
}

// Hindi fields are sent as '' when left empty; the backend stores that as null.
export interface FaqPayload {
  questionEn: string;
  answerEn: string;
  questionHi: string;
  answerHi: string;
  isActive: boolean;
}
