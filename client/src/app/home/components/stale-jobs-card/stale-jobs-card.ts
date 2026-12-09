import { Component, inject, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';

import { STALE_DAYS_THRESHOLD } from '../../../applications/logic/follow-ups';
import { JobApplication } from '../../../applications/models/job-application';
import { Person } from '../../../people/models/person';
import { StaleJobsDialog, StaleJobsDialogData } from '../stale-jobs-dialog/stale-jobs-dialog';

/**
 * כרטיס קטן עם מספר המשרות הישנות בלי תגובה. הן לא מופיעות ב"לעשות היום".
 * שום דבר לא עובר לארכיון לבד: רק בלחיצה על "העבר את כולן" (עם אישור) או אחרי בחירה בחלון.
 */
@Component({
  imports: [MatButtonModule],
  selector: 'app-stale-jobs-card',
  styleUrl: './stale-jobs-card.scss',
  templateUrl: './stale-jobs-card.html',
})
export class StaleJobsCard {
  private readonly dialog = inject(MatDialog);

  /** המשרות הישנות, הישנה ביותר ראשונה. */
  readonly jobs = input.required<JobApplication[]>();
  /** כדי להציג שם למשרה בלי שם חברה. */
  readonly people = input<ReadonlyMap<string, Person>>(new Map());
  /** בזמן שמירה הכפתורים כבויים. */
  readonly archiving = input(false);
  /** המזהים של המשרות שצריך להעביר לארכיון. */
  readonly archive = output<string[]>();

  protected readonly staleDays = STALE_DAYS_THRESHOLD;

  /** לחיצה ראשונה על "העבר את כולן" רק מבקשת אישור. */
  protected readonly confirmingAll = signal(false);

  protected archiveAll(): void {
    if (!this.confirmingAll()) {
      this.confirmingAll.set(true);
      return;
    }
    this.confirmingAll.set(false);
    this.archive.emit(this.jobs().map((job) => job.id));
  }

  protected choose(): void {
    this.confirmingAll.set(false);
    const data: StaleJobsDialogData = { jobs: this.jobs(), people: this.people() };
    this.dialog
      .open<StaleJobsDialog, StaleJobsDialogData, string[]>(StaleJobsDialog, {
        data,
        width: '520px',
        maxWidth: '95vw',
        autoFocus: 'dialog',
      })
      .afterClosed()
      .subscribe((ids) => {
        if (ids && ids.length > 0) {
          this.archive.emit(ids);
        }
      });
  }
}
