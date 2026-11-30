/**
 * A country's English name from its ISO 3166 alpha-2 code ("IN" → "India"),
 * for reading only; the code stays what is stored and sent. An unknown or
 * malformed code is shown as given rather than hidden.
 */
let regionNames: Intl.DisplayNames | null | undefined;

export function countryName(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) return code;
  if (regionNames === undefined) {
    try {
      regionNames = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
    } catch {
      regionNames = null;
    }
  }
  const name = regionNames?.of(normalized);
  // `ZZ` is ISO's own "unknown region": the code says more than that label.
  return name && name !== 'Unknown Region' ? name : code;
}

/**
 * A country's flag emoji from its ISO 3166 alpha-2 code ("CA" → 🇨🇦): the two
 * letters as regional indicator symbols. Empty for anything that is not two
 * letters, so a bad code shows no flag rather than a wrong one.
 */
export function countryFlag(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) return '';
  const REGIONAL_INDICATOR_A = 0x1f1e6;
  return String.fromCodePoint(
    ...[...normalized].map((letter) => REGIONAL_INDICATOR_A + letter.charCodeAt(0) - 65),
  );
}
