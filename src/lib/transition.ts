import { flushSync } from 'react-dom';

type Kind = 'page' | 'theme' | 'lang' | 'auth' | 'filter';

type VT = { ready: Promise<void>; finished: Promise<void> };
type DocWithVT = Document & { startViewTransition?: (cb: () => void) => VT };

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs a state update inside a View Transition when the browser supports it,
 * so the change animates (styles live in index.css under html[data-vt=…]).
 * Falls back to an instant update elsewhere or with reduced motion.
 */
export function transition(kind: Kind, update: () => void): VT | null {
  const doc = document as DocWithVT;
  if (!doc.startViewTransition || prefersReducedMotion()) {
    update();
    return null;
  }
  const root = document.documentElement;
  root.dataset.vt = kind;
  const vt = doc.startViewTransition(() => flushSync(update));
  vt.finished.finally(() => {
    if (root.dataset.vt === kind) delete root.dataset.vt;
  });
  return vt;
}
