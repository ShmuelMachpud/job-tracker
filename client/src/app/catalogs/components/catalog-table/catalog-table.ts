import { Component, computed, input, output } from '@angular/core';
import { MatTableModule } from '@angular/material/table';

import { CompanyAvatar } from '../../../applications/components/company-avatar/company-avatar';

/** שורה בטבלה של רשימה מנוהלת. */
export interface CatalogRow {
  id: string;
  name: string;
  /** שורה מתחת לשם, למשל תחום או תבנית. */
  subtitle: string | null;
  /** ערך לכל עמודה נוספת, לפי המפתח שלה. null = "-". */
  values: Record<string, string | null>;
  /** פריט מעומעם, למשל פלטפורמה לא פעילה. */
  muted?: boolean;
}

export interface CatalogColumn {
  key: string;
  label: string;
}

/** טבלה פשוטה לרשימות המנוהלות: שם עם אווטאר, ועמודות טקסט. לחיצה על שורה בוחרת אותה. */
@Component({
  imports: [CompanyAvatar, MatTableModule],
  selector: 'app-catalog-table',
  styleUrl: './catalog-table.scss',
  templateUrl: './catalog-table.html',
})
export class CatalogTable {
  readonly rows = input.required<CatalogRow[]>();
  readonly columns = input.required<CatalogColumn[]>();
  /** הכותרת של עמודת השם, למשל "חברה". */
  readonly nameLabel = input.required<string>();
  readonly rowSelected = output<CatalogRow>();

  protected readonly columnKeys = computed(() => ['name', ...this.columns().map((c) => c.key)]);
}
