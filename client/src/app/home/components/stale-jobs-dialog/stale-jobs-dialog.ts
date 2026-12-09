import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

import { daysBetween, todayIsoDate } from '../../../applications/logic/iso-date';
import { mainPersonId } from '../../../applications/logic/job-people';
import { jobSubtitle, jobTitle } from '../../../applications/logic/job-labels';
import { JobApplication } from '../../../applications/models/job-application';
import { Person } from '../../../people/models/person';

export interface StaleJobsDialogData {
  jobs: JobApplication[];
  people: ReadonlyMap<string, Person>;
}

/** בחירה אילו משרות ישנות להעביר לארכיון. החלון מחזיר את המזהים שנבחרו. */
@Component({
  imports: [MatButtonModule, MatCheckboxModule, MatDialogModule],
  selector: 'app-stale-jobs-dialog',
  styleUrl: './stale-jobs-dialog.scss',
  templateUrl: './stale-jobs-dialog.html',
})
export class StaleJobsDialog {
  private readonly data = inject<StaleJobsDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<StaleJobsDialog, string[]>);
  private readonly today = todayIsoDate();

  protected readonly jobs = this.data.jobs;
  protected readonly selected = signal<ReadonlySet<string>>(new Set());
  protected readonly allSelected = computed(() => this.selected().size === this.jobs.length);

  protected title(job: JobApplication): string {
    const personId = mainPersonId(job);
    const person = personId ? this.data.people.get(personId) : undefined;
    return jobTitle(job, person?.name ?? null);
  }

  protected detail(job: JobApplication): string {
    return `${jobSubtitle(job)} · הוגש לפני ${daysBetween(job.appliedAt, this.today)} ימים`;
  }

  protected toggle(id: string, checked: boolean): void {
    const next = new Set(this.selected());
    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    this.selected.set(next);
  }

  protected toggleAll(checked: boolean): void {
    this.selected.set(checked ? new Set(this.jobs.map((job) => job.id)) : new Set());
  }

  protected submit(): void {
    this.dialogRef.close([...this.selected()]);
  }
}
