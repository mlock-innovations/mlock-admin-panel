export type AppContentTabId = 'contact' | 'legal' | 'version' | 'faq';

export interface AppContentTab {
  readonly id: AppContentTabId;
  readonly label: string;
}

/** The sections of the App Content page, in the order they appear as tabs. */
export const APP_CONTENT_TABS: readonly AppContentTab[] = [
  { id: 'contact', label: 'Contact & links' },
  { id: 'legal', label: 'Legal links' },
  { id: 'version', label: 'Version control' },
  { id: 'faq', label: 'FAQs' },
];

export const DEFAULT_APP_CONTENT_TAB: AppContentTabId = 'contact';
