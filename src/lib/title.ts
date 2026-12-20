/** Titles mark the line break of the headline with " | ". */
export function splitTitle(title: string): [string, string | null] {
  const i = title.indexOf(" | ");
  return i < 0 ? [title, null] : [title.slice(0, i), title.slice(i + 3)];
}

/** Title without the line-break marker, for <title> and meta tags. */
export function plainTitle(title: string): string {
  return title.replace(" | ", " ");
}
