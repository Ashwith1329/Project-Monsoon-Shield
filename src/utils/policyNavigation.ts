export type CoreTab = 'dashboard' | 'hotspots' | 'quality' | 'report' | 'assistant';
export type PolicyTab = 'about' | 'contact' | 'privacy' | 'terms';
export type ActiveTab = CoreTab | PolicyTab;

const PATH_TO_TAB: Record<string, ActiveTab> = {
  '/about': 'about',
  '/about-us': 'about',
  '/contact': 'contact',
  '/contact-us': 'contact',
  '/privacy': 'privacy',
  '/privacy-policy': 'privacy',
  '/terms': 'terms',
  '/terms-and-conditions': 'terms',
};

const TAB_TO_PATH: Record<ActiveTab, string> = {
  dashboard: '/',
  hotspots: '/',
  quality: '/',
  report: '/',
  assistant: '/',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy-policy',
  terms: '/terms',
};

const VALID_TABS = new Set<ActiveTab>([
  'dashboard',
  'hotspots',
  'quality',
  'report',
  'assistant',
  'about',
  'contact',
  'privacy',
  'terms',
]);

export function isPolicyTab(tab: ActiveTab): tab is PolicyTab {
  return tab === 'about' || tab === 'contact' || tab === 'privacy' || tab === 'terms';
}

export function resolveInitialRoute(
  pathname: string,
  search: string
): { showHero: boolean; activeTab: ActiveTab } {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const pathTab = PATH_TO_TAB[normalizedPath.toLowerCase()];
  if (pathTab) {
    return { showHero: false, activeTab: pathTab };
  }

  const params = new URLSearchParams(search);
  const autostart = params.get('autostart') === '1' || params.get('autostart') === 'true';
  const requestedTab = params.get('tab') as ActiveTab | null;

  if (requestedTab && VALID_TABS.has(requestedTab)) {
    return { showHero: false, activeTab: requestedTab };
  }

  if (autostart) {
    return { showHero: false, activeTab: 'dashboard' };
  }

  return { showHero: true, activeTab: 'dashboard' };
}

export function getPathForTab(tab: ActiveTab): string {
  return TAB_TO_PATH[tab] || '/';
}

export function getTitleForTab(tab: ActiveTab): string {
  switch (tab) {
    case 'privacy':
      return 'Privacy Policy · Narmada River Conservation';
    case 'terms':
      return 'Terms & Conditions · Narmada River Conservation';
    case 'about':
      return 'About Us · Narmada River Conservation';
    case 'contact':
      return 'Contact Us · Narmada River Conservation';
    case 'hotspots':
      return 'NGT Drain Hotspots · Narmada River Conservation';
    case 'quality':
      return 'Water Quality Trends · Narmada River Conservation';
    case 'report':
      return 'Report Pollution · Narmada River Conservation';
    case 'assistant':
      return 'Eco Assistant · Narmada River Conservation';
    default:
      return 'Narmada River Conservation & Environmental Intelligence';
  }
}

export interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const subject = values.subject.trim();
  const message = values.message.trim();

  if (name.length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (subject.length < 3) {
    errors.subject = 'Please provide a brief subject.';
  }
  if (message.length < 10) {
    errors.message = 'Please enter a message of at least 10 characters.';
  }

  return errors;
}
