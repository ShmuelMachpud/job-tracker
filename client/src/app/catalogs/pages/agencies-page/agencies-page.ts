import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';

import { ActivitiesStore } from '../../../activities/state/activities-store';
import { lastActivityByJob } from '../../../applications/logic/last-activity';
import { ApplicationsStore } from '../../../applications/state/applications-store';
import { SortState } from '../../../common/logic/sorting';
import { AppShell } from '../../../layout/app-shell/app-shell';
import { PeopleStore } from '../../../people/state/people-store';
import { CatalogTable } from '../../components/catalog-table/catalog-table';
import { OrganizationTabs } from '../../components/organization-tabs/organization-tabs';
import {
  countEmployersByAgency,
  countJobsBy,
  countLabel,
  countPeopleByOrganization,
  dateLabel,
  matchesQuery,
  sortRows,
} from '../../logic/catalog-summary';
import { lastActivityByOrganization } from '../../logic/organization-activity';
import { CatalogColumn, CatalogRow } from '../../models/catalog-row';
import { OrganizationsStore } from '../../state/catalog-store';

/** חברות ההשמה: חיפוש, ומיון בלחיצה על כותרת. */
@Component({
  imports: [
    AppShell,
    CatalogTable,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    OrganizationTabs,
  ],
  selector: 'app-agencies-page',
  styleUrl: '../catalog-list.scss',
  templateUrl: './agencies-page.html',
})
export class AgenciesPage implements OnInit {
  protected readonly store = inject(OrganizationsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly people = inject(PeopleStore);
  private readonly activities = inject(ActivitiesStore);
  private readonly router = inject(Router);

  protected readonly query = signal('');

  /** ברירת המחדל: הפעילות האחרונה למעלה. */
  protected readonly sort = signal<SortState>({ column: 'lastActivity', direction: 'desc' });

  protected readonly columns: CatalogColumn[] = [
    { key: 'jobs', label: 'משרות' },
    { key: 'employers', label: 'חברות מעסיקות' },
    { key: 'recruiters', label: 'מגייסות' },
    { key: 'lastActivity', label: 'פעילות אחרונה' },
  ];

  protected readonly rows = computed<CatalogRow[]>(() => {
    const applications = this.applications.applications();
    const jobs = countJobsBy(applications, 'agencyId');
    const employers = countEmployersByAgency(applications);
    const recruiters = countPeopleByOrganization(this.people.people());
    const lastActivity = lastActivityByOrganization(
      applications,
      lastActivityByJob(applications, this.activities.activities()),
      this.activities.activities(),
      this.people.people(),
    );

    const rows = this.store
      .agencies()
      .filter((agency) => matchesQuery(this.query(), agency.name))
      .map((agency) => ({
        id: agency.id,
        name: agency.name,
        subtitle: agency.website,
        values: {
          jobs: countLabel(jobs.get(agency.id)),
          employers: countLabel(employers.get(agency.id)),
          recruiters: countLabel(recruiters.get(agency.id)),
          lastActivity: dateLabel(lastActivity.get(agency.id)),
        },
        sortValues: {
          jobs: jobs.get(agency.id) ?? 0,
          employers: employers.get(agency.id) ?? 0,
          recruiters: recruiters.get(agency.id) ?? 0,
          lastActivity: lastActivity.get(agency.id) ?? null,
        },
      }));
    return sortRows(rows, this.sort());
  });

  protected readonly summary = computed(() => {
    const count = this.store.agencies().length;
    if (count === 0) {
      return 'כאן מרוכזות חברות ההשמה שאתה עובד איתן, עם המגייסות והמשרות שעברו דרכן.';
    }
    return count === 1 ? 'חברת השמה אחת ברשימה' : `${count} חברות השמה ברשימה`;
  });

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.applications.ensureLoaded();
    this.people.ensureLoaded();
    this.activities.ensureLoaded();
  }

  protected onQueryInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected open(row: CatalogRow): void {
    this.router.navigate(['/agencies', row.id]);
  }
}
