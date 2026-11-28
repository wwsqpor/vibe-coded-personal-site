import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { resetKeyStoreForTests } from '@/auth/keyStore';

/*
 * jsdom (the test browser) lacks a few browser features the site uses.
 * These small stand-ins let the components run; they do not fake any app logic.
 */

// Reduced motion is ON by default in tests, so endless animation loops stay
// quiet. Tests that check an animation turn it off with setReducedMotion(false).
const flags = globalThis as unknown as { __reducedMotion: boolean };
flags.__reducedMotion = true;

if (typeof window !== 'undefined') {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('prefers-reduced-motion') ? flags.__reducedMotion : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;

  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  window.ResizeObserver = NoopObserver as unknown as typeof ResizeObserver;
  window.IntersectionObserver = NoopObserver as unknown as typeof IntersectionObserver;

  window.scrollTo = (() => {}) as typeof window.scrollTo;
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.animate = (() => ({ finished: Promise.resolve(), cancel() {} })) as unknown as Element['animate'];
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.hasPointerCapture = () => false;
  // No canvas drawing in jsdom: the animations detect this and simply skip drawing.
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
}

beforeEach(() => {
  flags.__reducedMotion = true;
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks(); // e.g. "storage blocked" stand-ins, before clearing storage below
  if (typeof window === 'undefined') return; // pure-logic tests run without a browser
  cleanup();
  await resetKeyStoreForTests(); // forget any signed-in key between tests
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.className = '';
  document.documentElement.removeAttribute('data-vt');
});
