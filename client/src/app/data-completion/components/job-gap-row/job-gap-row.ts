import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';

import { jobSubtitle, jobTitle } from '../../../applications/logic/job-labels';
import { serverMessage } from '../../../catalogs/components/catalog-form-dialog/catalog-form-dialog';
import { NameField } from '../../../catalogs/components/name-field/name-field';
import { emptyToNull } from '../../../catalogs/logic/catalog-names';
import { OrganizationsStore, PlatformsStore } from '../../../catalogs/state/catalog-store';
import { JOB_GAP_LABELS, JobFixRequest, JobGap, JobWithGaps } from '../../models/data-completion';
import { DataCompletionStore } from '../../state/data-completion-store';

/** כפתור ההשלמה של כל פרט חסר. */
const ADD_LABELS: Record<JobGap, string> = {
  employer: 'חברה',
  platform: 'פלטפורמה',
  url: 'קישור',
};

/**
 * משרה שחסרים בה פרטים. לכל פרט חסר כפתור, שפותח במקום שדה אחד ושמירה.
 * אחרי השמירה המשרה מתעדכנת בזיכרון, והפרט נעלם מהשורה (או השורה כולה מהרשימה).
 */
@Component({
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    NameField,
    ReactiveFormsModule,
    RouterLink,
  ],
  selector: 'app-job-gap-row',
  styleUrl: '../completion-row.scss',
  templateUrl: './job-gap-row.html',
})
export class JobGapRow {
  readonly item = input.required<JobWithGaps>();

  private readonly store = inject(DataCompletionStore);
  protected readonly organizations = inject(OrganizationsStore);
  protected readonly platforms = inject(PlatformsStore);

  protected readonly gapLabels = JOB_GAP_LABELS;
  protected readonly addLabels = ADD_LABELS;

  protected readonly title = computed(() => jobTitle(this.item().job));
  /** כשהחברה חסרה, התפקיד כבר בשם, ו"חברה לא ידועה" חוזר על "בלי חברה". */
  protected readonly subtitle = computed(() =>
    this.item().gaps.includes('employer') ? null : jobSubtitle(this.item().job),
  );

  /** הפרט שנפתח להשלמה. null = רק הכפתורים. */
  protected readonly editing = signal<JobGap | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly employer = new FormControl('', { nonNullable: true });
  protected readonly platform = new FormControl<string | null>(null);
  protected readonly url = new FormControl('', { nonNullable: true });

  protected edit(gap: JobGap): void {
    this.employer.reset();
    this.platform.reset();
    this.url.reset();
    this.error.set(null);
    this.editing.set(gap);
  }

  protected cancel(): void {
    this.editing.set(null);
    this.error.set(null);
  }

  protected save(): void {
    const request = this.request();
    if (!request) {
      this.error.set('צריך למלא ערך לפני השמירה');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.store.fixJob(this.item().job.id, request).subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(null);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(serverMessage(error) ?? 'השמירה נכשלה. אפשר לנסות שוב.');
      },
    });
  }

  /** הבקשה לפי השדה שנפתח, או null כשהשדה ריק. */
  private request(): JobFixRequest | null {
    switch (this.editing()) {
      case 'employer': {
        const name = emptyToNull(this.employer.value);
        return name ? { employerName: name } : null;
      }
      case 'platform':
        return this.platform.value ? { platformId: this.platform.value } : null;
      case 'url': {
        const url = emptyToNull(this.url.value);
        return url ? { url } : null;
      }
      default:
        return null;
    }
  }
}
