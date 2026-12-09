import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { ApplicationsStore } from '../../applications/state/applications-store';
import { countJobsBy } from '../../catalogs/logic/catalog-summary';
import { countJobsByPerson } from '../../people/logic/person-summary';
import { PeopleStore } from '../../people/state/people-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { AffiliationRow } from '../components/affiliation-row/affiliation-row';
import { DuplicateRow } from '../components/duplicate-row/duplicate-row';
import { JobGapRow } from '../components/job-gap-row/job-gap-row';
import {
  MergeDialog,
  MergeDialogData,
  MergeDialogResult,
} from '../components/merge-dialog/merge-dialog';
import { NoteLeftoverRow } from '../components/note-leftover-row/note-leftover-row';
import { organizationSide, personSide, toDuplicateView } from '../logic/duplicate-views';
import { DuplicateView, JOB_GAP_LABELS, JobGap } from '../models/data-completion';
import { DataCompletionStore } from '../state/data-completion-store';

/** כמה שורות מוצגות ברשימה ארוכה בהתחלה, וכמה נוספות בכל לחיצה על "הצג עוד". */
const PAGE_SIZE = 20;

const JOB_GAPS: JobGap[] = ['employer', 'platform', 'url'];

/**
 * מסך קבוע להשלמת נתונים: משרות שחסרים בהן פרטים, טקסט שנשאר בהערות מההסבות,
 * אנשים בלי שיוך, וכפילויות אפשריות של אנשים ושל ארגונים. כל שורה עם תיקון מהיר במקום.
 */
@Component({
  imports: [
    AffiliationRow,
    AppShell,
    DuplicateRow,
    JobGapRow,
    MatButtonModule,
    MatButtonToggleModule,
    MatProgressBarModule,
    NoteLeftoverRow,
  ],
  selector: 'app-data-completion-page',
  styleUrl: './data-completion-page.scss',
  templateUrl: './data-completion-page.html',
})
export class DataCompletionPage implements OnInit {
  protected readonly store = inject(DataCompletionStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly people = inject(PeopleStore);
  private readonly dialog = inject(MatDialog);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly jobGaps = JOB_GAPS;
  protected readonly gapLabels = JOB_GAP_LABELS;

  /** סינון המשרות לפי מה שחסר בהן. null = הכול. */
  protected readonly gapFilter = signal<JobGap | null>(null);
  protected readonly jobsShown = signal(PAGE_SIZE);
  protected readonly leftoversShown = signal(PAGE_SIZE);

  protected readonly gapCounts = computed(() => {
    const counts: Record<JobGap, number> = { employer: 0, platform: 0, url: 0 };
    this.store.jobsWithGaps().forEach(({ gaps }) => gaps.forEach((gap) => counts[gap]++));
    return counts;
  });

  protected readonly filteredJobs = computed(() => {
    const gap = this.gapFilter();
    return gap === null
      ? this.store.jobsWithGaps()
      : this.store.jobsWithGaps().filter(({ gaps }) => gaps.includes(gap));
  });

  protected readonly duplicatePeople = computed(() => {
    const jobs = countJobsByPerson(this.applications.applications());
    return this.store
      .duplicatePeople()
      .map((pair) =>
        toDuplicateView(pair, (person) =>
          personSide(person, this.people.orgOf(person), jobs.get(person.id)?.total ?? 0),
        ),
      );
  });

  protected readonly duplicateOrganizations = computed(() => {
    const asEmployer = countJobsBy(this.applications.applications(), 'employerId');
    const asAgency = countJobsBy(this.applications.applications(), 'agencyId');
    return this.store
      .duplicateOrganizations()
      .map((pair) =>
        toDuplicateView(pair, (organization) =>
          organizationSide(
            organization,
            (asEmployer.get(organization.id)?.total ?? 0) +
              (asAgency.get(organization.id)?.total ?? 0),
          ),
        ),
      );
  });

  protected readonly summary = computed(() => {
    const total = this.store.total();
    return total === 0
      ? 'הכול מלא. אין כרגע מה להשלים.'
      : total === 1
        ? 'פריט אחד להשלמה'
        : `${total} פריטים להשלמה`;
  });

  ngOnInit(): void {
    this.store.ensureLoaded();
  }

  protected onGapFilterChange(gap: JobGap | null): void {
    this.gapFilter.set(gap);
    this.jobsShown.set(PAGE_SIZE);
  }

  protected merge(kind: MergeDialogData['kind'], pair: DuplicateView): void {
    this.dialog.open<MergeDialog, MergeDialogData, MergeDialogResult>(MergeDialog, {
      data: { kind, first: pair.first, second: pair.second },
      width: '520px',
      maxWidth: '95vw',
    });
  }

  protected markNotDuplicate(pair: DuplicateView): void {
    this.store.markNotDuplicate(pair.key);
  }
}
