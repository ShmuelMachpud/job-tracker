import { Component, computed, input, model, output } from '@angular/core';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';

import { CompanyAvatar } from '../../../applications/components/company-avatar/company-avatar';
import { SortState } from '../../../common/logic/sorting';
import { CatalogColumn, CatalogRow, NAME_COLUMN } from '../../models/catalog-row';

/**
 * טבלה פשוטה לרשימות המנוהלות: שם עם אווטאר, ועמודות טקסט. לחיצה על שורה בוחרת אותה.
 * לחיצה על כותרת משנה את המיון. הטבלה רק מודיעה על המיון: הדף ממיין את השורות.
 */
@Component({
  imports: [CompanyAvatar, MatSortModule, MatTableModule],
  selector: 'app-catalog-table',
  styleUrl: './catalog-table.scss',
  templateUrl: './catalog-table.html',
})
export class CatalogTable {
  readonly rows = input.required<CatalogRow[]>();
  readonly columns = input.required<CatalogColumn[]>();
  /** הכותרת של עמודת השם, למשל "חברה". */
  readonly nameLabel = input.required<string>();
  readonly sort = model.required<SortState>();
  readonly rowSelected = output<CatalogRow>();

  protected readonly nameColumn = NAME_COLUMN;
  protected readonly columnKeys = computed(() => [
    NAME_COLUMN,
    ...this.columns().map((c) => c.key),
  ]);

  /** לחיצה על כותרת עמודה. ביטול המיון כבוי, ולכן תמיד יש כיוון. */
  protected onSortChange({ active, direction }: Sort): void {
    if (direction !== '') {
      this.sort.set({ column: active, direction });
    }
  }
}
