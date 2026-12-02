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
