import { useApp } from '@/state/AppContext';
import { content, type Content } from '@/site/content';
import type { Ui } from '@/i18n';

export type SiteText = Ui & Content;

/** All text for the signed-in site in the current language: public UI text plus the private content. */
export function useSiteText(): SiteText {
  const { t, lang } = useApp();
  return { ...t, ...(content[lang] as Content) };
}
