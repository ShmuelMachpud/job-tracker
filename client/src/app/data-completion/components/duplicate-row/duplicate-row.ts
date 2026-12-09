import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { DUPLICATE_REASON_LABELS, DuplicateView } from '../../models/data-completion';

/** שני אנשים או שני ארגונים שאולי הם אותו אחד: מיזוג, או סימון "לא כפילות". */
@Component({
  imports: [MatButtonModule, MatIconModule, RouterLink],
  selector: 'app-duplicate-row',
  styleUrls: ['../completion-row.scss', './duplicate-row.scss'],
  templateUrl: './duplicate-row.html',
})
export class DuplicateRow {
  readonly pair = input.required<DuplicateView>();

  readonly merge = output<DuplicateView>();
  readonly notDuplicate = output<DuplicateView>();

  protected readonly reasonLabels = DUPLICATE_REASON_LABELS;
}
