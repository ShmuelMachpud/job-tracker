import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, model, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';

import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUSES,
  ApplicationStatus,
} from '../../models/application-status';
import { JobApplication } from '../../models/job-application';
import { jobLink, jobSubtitle, jobTitle } from '../../logic/job-labels';
import { waitingLabel } from '../../logic/last-activity';
import { JobSortColumn } from '../../logic/sort-applications';
import { CompanyAvatar } from '../company-avatar/company-avatar';
import { StatusBadge } from '../status-badge/status-badge';
import { Person } from '../../../people/models/person';
import { OrganizationsStore, PlatformsStore } from '../../../catalogs/state/catalog-store';
import { SortState } from '../../../common/logic/sorting';
import { mainPersonId } from '../../logic/job-people';

export interface StatusChangeEvent {
  id: string;
  status: ApplicationStatus;
}

@Component({
  imports: [
    CompanyAvatar,
    DatePipe,
    MatIconModule,
    MatMenuModule,
    MatSortModule,
    MatTableModule,
    RouterLink,
    StatusBadge,
  ],
  selector: 'app-applications-table',
  styleUrl: './applications-table.scss',
  templateUrl: './applications-table.html',
})
export class ApplicationsTable {
  readonly applications = input.required<JobApplication[]>();
  readonly statusChange = output<StatusChangeEvent>();
  readonly rowSelected = output<JobApplication>();

  /**
   * המגייסים, כדי להציג את שם המגייס בכל שורה.
   * בלי מגייסים (למשל במסך של מגייס אחד, שבו כולן שלו) אין עמודת מגייס.
   */
  readonly people = input<ReadonlyMap<string, Person> | null>(null);

  /** ימים מאז הפעילות האחרונה בכל משרה. בלי זה אין עמודת "ממתין". */
  readonly waitingDays = input<ReadonlyMap<string, number> | null>(null);

  /** המיון שנבחר. בלי מיון (למשל בעמוד של אדם) הכותרות לא לחיצות, והמיון נשאר של הרשימה. */
  readonly sort = model<SortState<JobSortColumn> | null>(null);

  private readonly platforms = inject(PlatformsStore);
  private readonly organizations = inject(OrganizationsStore);

  protected readonly columns = computed(() =>
    [
      'job',
      'status',
      this.people() ? 'source' : null,
      this.waitingDays() ? 'waiting' : null,
      'nextAction',
    ].filter((column): column is string => column !== null),
  );
  protected readonly statuses = APPLICATION_STATUSES;

  /** הרכיב לא מוסיף כאן את המגייס לשם: הוא מופיע בעמודה משלו (ובטלפון בשורה מתחת). */
  protected title(application: JobApplication): string {
    return jobTitle(application);
  }

  protected readonly subtitle = jobSubtitle;
  protected readonly link = jobLink;

  /** האדם הראשי במשרה: המפרסם או המגייס. */
  protected personFor(application: JobApplication): Person | null {
    const id = mainPersonId(application);
    return id ? (this.people()?.get(id) ?? null) : null;
  }

  /** הפלטפורמה שבה מצאתי את המשרה, כשאין איש קשר. */
  protected platformFor(application: JobApplication): string | null {
    return this.platforms.nameOf(application.platformId);
  }

  /** חברת ההשמה, שמוצגת בשורה השנייה של "דרך מי / פלטפורמה". */
  protected agencyFor(application: JobApplication): string | null {
    return this.organizations.nameOf(application.agencyId);
  }

  protected waitingFor(application: JobApplication): string | null {
    const days = this.waitingDays()?.get(application.id);
    return days === undefined ? null : waitingLabel(days);
  }

  /** לחיצה על כותרת עמודה. ביטול המיון כבוי, ולכן תמיד יש כיוון. */
  protected onSortChange({ active, direction }: Sort): void {
    if (direction !== '') {
      this.sort.set({ column: active as JobSortColumn, direction });
    }
  }

  protected rowLabel(application: JobApplication): string {
    return `${jobTitle(application)}, ${application.role}. לחץ לפרטי המשרה`;
  }

  protected statusTriggerLabel(application: JobApplication): string {
    return `סטטוס: ${APPLICATION_STATUS_LABELS[application.status]}. לחץ לשינוי`;
  }

  protected selectStatus(application: JobApplication, status: ApplicationStatus): void {
    if (status !== application.status) {
      this.statusChange.emit({ id: application.id, status });
    }
  }
}
