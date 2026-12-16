const MONTHS = {
  sv: ['jan', 'feb', 'mars', 'apr', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/**
 * '2026-12-31' -> '31 dec 2026' / '31 Dec 2026'. Reads the date part only,
 * so a deadline never shifts a day with the phone's time zone. Anything
 * unparseable is returned as it came.
 */
export function formatDate(value: string | null | undefined, lang: 'sv' | 'en'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
  if (!m) return value ?? '';
  const month = MONTHS[lang][Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : value!;
}
