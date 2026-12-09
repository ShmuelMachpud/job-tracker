import { SortDirection, SortValue } from '../../common/logic/sorting';

/** שורה בטבלה של רשימה מנוהלת. */
export interface CatalogRow {
  id: string;
  name: string;
  /** שורה מתחת לשם, למשל תחום או תבנית. */
  subtitle: string | null;
  /** ערך לתצוגה לכל עמודה נוספת, לפי המפתח שלה. null = "-". */
  values: Record<string, string | null>;
  /** הערך שלפיו ממיינים כל עמודה נוספת, לפי המפתח שלה. null = בסוף. */
  sortValues: Record<string, SortValue>;
  /** פריט מעומעם, למשל פלטפורמה לא פעילה. */
  muted?: boolean;
}

export interface CatalogColumn {
  key: string;
  label: string;
  /** הכיוון בלחיצה הראשונה. ברירת מחדל: מהגדול לקטן, כי במספרים ובתאריכים זה מה שמעניין. */
  start?: SortDirection;
}

/** המפתח של עמודת השם, שקיימת בכל טבלה. */
export const NAME_COLUMN = 'name';
