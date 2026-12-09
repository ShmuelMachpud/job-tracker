/** השוואת שמות: בלי הבדל בין אותיות גדולות וקטנות ובלי רווחים בקצוות, כמו בשרת. */
export function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase();
}

/** הפריטים ששמם מכיל את הטקסט שהוקלד, להשלמה אוטומטית. */
export function matchByName<T extends { name: string }>(items: readonly T[], text: string): T[] {
  const query = normalizeName(text);
  return query === ''
    ? [...items]
    : items.filter((item) => normalizeName(item.name).includes(query));
}

/** טקסט ריק הופך ל־null, ומסירים רווחים מהקצוות. */
export function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** פריט אחר עם אותו שם (בלי הבדל באותיות גדולות וברווחים בקצוות). הפריט שנערך עצמו לא נחשב. */
export function findSameName<T extends { id: string; name: string }>(
  items: readonly T[],
  name: string,
  excludeId: string | null,
): T | null {
  const normalized = normalizeName(name);
  if (normalized === '') {
    return null;
  }
  return (
    items.find((item) => item.id !== excludeId && normalizeName(item.name) === normalized) ?? null
  );
}
