import type { Lang } from "./routes";

/** Language names in their own language, for the footer menu. */
export const LANGUAGE_NAMES: Record<Lang, string> = { en: "English", de: "Deutsch", it: "Italiano", es: "Español" };

/** Round flags as inline SVG (24×24, clipped to a circle). The English entry uses the UK flag. */
export const FLAGS: Record<Lang, string> = {
  de: `<rect width="24" height="8" fill="#1f1f1f"/><rect y="8" width="24" height="8" fill="#dd2c2c"/><rect y="16" width="24" height="8" fill="#ffce00"/>`,
  it: `<rect width="8" height="24" fill="#009246"/><rect x="8" width="8" height="24" fill="#fff"/><rect x="16" width="8" height="24" fill="#ce2b37"/>`,
  es: `<rect width="24" height="24" fill="#c60b1e"/><rect y="6" width="24" height="12" fill="#ffc400"/>`,
  en: `<rect width="24" height="24" fill="#012169"/><path d="M0 0L24 24M24 0L0 24" stroke="#fff" stroke-width="5"/><path d="M0 0L24 24M24 0L0 24" stroke="#c8102e" stroke-width="2"/><path d="M12 0V24M0 12H24" stroke="#fff" stroke-width="7"/><path d="M12 0V24M0 12H24" stroke="#c8102e" stroke-width="4"/>`,
};

export function flagSvg(lang: Lang, size = 24): string {
  const id = `flag-${lang}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="12" cy="12" r="12"/></clipPath></defs><g clip-path="url(#${id})">${FLAGS[lang]}</g></svg>`;
}
