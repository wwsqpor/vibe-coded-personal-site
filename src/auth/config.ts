/**
 * Sign-in settings. The account itself (username and password) is NOT here:
 * it lives in the .env file and is only used at build time to encrypt the
 * site. See .env.example and README.md → "Sign-in".
 */

/** How long "Remember me" keeps someone signed in on this device, in days. */
export const REMEMBER_ME_DAYS = 30;

/** Without "Remember me": signed out when the tab closes, and at the latest after this many hours. */
export const SESSION_HOURS = 12;

/** Wrong sign-ins allowed before the form is locked for LOCKOUT_SECONDS. */
export const MAX_ATTEMPTS = 5;
export const LOCKOUT_SECONDS = 30;
