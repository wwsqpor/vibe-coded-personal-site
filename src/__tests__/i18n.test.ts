import { describe, expect, it } from 'vitest';
import { languages, ui, type Lang } from '@/i18n';
import { content } from '@/site/content';
import { disciplinesText } from '@/components/DisciplinesPage';
import { interestsText } from '@/components/InterestsPage';
import { activitiesText } from '@/components/ActivitiesPage';
import { plansText } from '@/components/PlansPage';
import { projectsText } from '@/components/ProjectsPage';

const LANGS: Lang[] = ['en', 'ru', 'kk', 'it', 'cs'];

/** Lists every problem where `other` differs in shape from `base` or has an empty text. */
function compare(base: unknown, other: unknown, path: string, problems: string[]) {
  if (typeof base === 'string') {
    if (typeof other !== 'string') problems.push(`${path}: missing`);
    else if (!other.trim()) problems.push(`${path}: empty`);
    return;
  }
  if (Array.isArray(base)) {
    if (!Array.isArray(other)) return problems.push(`${path}: not a list`);
    if (other.length !== base.length) problems.push(`${path}: ${other.length} items, expected ${base.length}`);
    base.forEach((b, i) => compare(b, other[i], `${path}[${i}]`, problems));
    return;
  }
  if (base && typeof base === 'object') {
    if (!other || typeof other !== 'object') return problems.push(`${path}: missing`);
    for (const k of Object.keys(base)) compare((base as never)[k], (other as never)[k], `${path}.${k}`, problems);
    for (const k of Object.keys(other)) if (!(k in base)) problems.push(`${path}.${k}: extra key not in English`);
  }
}

const sets = {
  'i18n.ts (sign-in screen)': ui,
  'site/content.ts (about, achievements, menu…)': content,
  'Disciplines page': disciplinesText,
  'Interests page': interestsText,
  'Activities page': activitiesText,
  'Future plans page': plansText,
  'Projects page': projectsText,
} as Record<string, Record<Lang, unknown>>;

describe('translations', () => {
  it('offers exactly the five supported languages', () => {
    expect(languages.map((l) => l.code).sort()).toEqual([...LANGS].sort());
    for (const l of languages) expect(l.label.trim()).not.toBe('');
  });

  for (const [name, texts] of Object.entries(sets)) {
    it(`${name}: every language has every English text, non-empty and with the same structure`, () => {
      const problems: string[] = [];
      for (const lang of LANGS.slice(1)) compare(texts.en, texts[lang], lang, problems);
      expect(problems).toEqual([]);
    });
  }

  it('keeps the same placeholders ({amount}, {s}) in every language', () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const [name, texts] of Object.entries(sets)) {
      const en = texts.en as Record<string, unknown>;
      for (const key of Object.keys(en)) {
        if (typeof en[key] !== 'string') continue;
        for (const lang of LANGS) {
          const value = (texts[lang] as Record<string, string>)[key];
          expect(placeholders(value), `${name} ${lang}.${key}`).toBe(placeholders(en[key] as string));
        }
      }
    }
  });

  it('has no leftover English in the menu labels of other languages', () => {
    for (const lang of LANGS.slice(1)) {
      for (const key of ['navAbout', 'navAchievements'] as const) {
        expect(content[lang][key], `${lang}.${key}`).not.toBe(content.en[key]);
      }
    }
  });

  it('keeps only sign-in text, the privacy notice, control labels and the page description in the public i18n.ts (page text belongs in the encrypted site/content.ts)', () => {
    for (const key of Object.keys(ui.en)) expect(key, key).toMatch(/^(auth|rights$|privacy$|changeLanguage$|toggleTheme$|toggleMenu$|metaDescription$)/);
  });
});
