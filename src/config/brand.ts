export interface SocialLink {
  readonly id: 'telegram' | 'eitaa';
  readonly label: string;
  readonly url: string;
}

export interface BrandConfig {
  readonly appTitle: string;
  readonly appSubtitle: string;
  readonly watermarkText: string;
  readonly socialLinks: readonly SocialLink[];
  readonly exportPrefix: string;
  readonly projectAppId: string;
  readonly copyrightNotice: string;
}

/**
 * Central branding & copyright configuration.
 * Currently preserves original identity/links untouched as requested;
 * swap values here later to rebrand the entire application at once.
 */
export const BRAND: BrandConfig = {
  appTitle: 'تخته تعاملی ریاضی',
  appSubtitle: 'وایت‌برد دیجیتال آموزشی',
  watermarkText: 'فاطمه وحیدیان',
  socialLinks: [
    {
      id: 'telegram',
      label: 'تلگرام',
      url: 'https://t.me/teachervahidian',
    },
    {
      id: 'eitaa',
      label: 'ایتا',
      url: 'https://eitaa.com/teachervahidian',
    },
  ],
  exportPrefix: 'takhte',
  projectAppId: 'takhte',
  copyrightNotice: '',
};
