import type { Lang } from "./i18n/routes";

export const IMPRINT_URL = "https://jakobleve.com/impressum";

/** Contact for the header button and the call to action after the email gate. */
export const CONTACT_EMAIL = "mail@jakobleve.com";

/** mailto link with a prefilled subject. */
export const contactHref = (subject: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;

/** Where the trial button leads. Placeholders: in the case study this was the client's signup page per country. */
export const TRIAL_URLS: Record<Lang, string> = {
  it: "https://example.com/it/register",
  es: "https://example.com/es/register",
  en: "https://example.com/en/register",
  de: "https://example.com/de/register",
};
