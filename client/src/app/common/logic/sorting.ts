/** כיוון מיון: מהקטן לגדול, או מהגדול לקטן. */
export type SortDirection = 'asc' | 'desc';

/** לפי איזו עמודה הטבלה ממוינת, ובאיזה כיוון. */
export interface SortState<TColumn extends string = string> {
  column: TColumn;
  direction: SortDirection;
}

/** ערך שלפיו ממיינים. null = אין ערך, ושורה כזו תמיד בסוף. */
export type SortValue = string | number | null;

/**
 * מיון לפי הערך של העמודה שנבחרה.
 * שורות בלי ערך תמיד בסוף, בשני הכיוונים. בערכים שווים נשמר הסדר הקודם.
 */
export function sortBy<TItem, TColumn extends string>(
  items: readonly TItem[],
  sort: SortState<TColumn>,
  valueOf: (item: TItem, column: TColumn) => SortValue,
): TItem[] {
  const factor = sort.direction === 'asc' ? 1 : -1;

  return [...items].sort((a, b) => {
    const first = valueOf(a, sort.column);
    const second = valueOf(b, sort.column);
    if (first === null || second === null) {
      return first === second ? 0 : first === null ? 1 : -1;
    }
    return factor * compareValues(first, second);
  });
}

function compareValues(first: string | number, second: string | number): number {
  if (typeof first === 'number' && typeof second === 'number') {
    return first - second;
  }
  return String(first).localeCompare(String(second), 'he');
}
