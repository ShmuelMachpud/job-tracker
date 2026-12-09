import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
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

/** החברות המעסיקות: חיפוש, סינון לפי תחום, ומיון בלחיצה על כותרת. */
@Component({
  imports: [
    AppShell,
    CatalogTable,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    OrganizationTabs,
  ],
  selector: 'app-companies-page',
  styleUrl: '../catalog-list.scss',
  templateUrl: './companies-page.html',
})
export class CompaniesPage implements OnInit {
  protected readonly store = inject(OrganizationsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly people = inject(PeopleStore);
  private readonly activities = inject(ActivitiesStore);
  private readonly router = inject(Router);

  protected readonly query = signal('');
  /** null = כל התחומים. */
  protected readonly industry = signal<string | null>(null);

  /** ברירת המחדל: הפעילות האחרונה למעלה. */
  protected readonly sort = signal<SortState>({ column: 'lastActivity', direction: 'desc' });

  protected readonly columns: CatalogColumn[] = [
    { key: 'jobs', label: 'משרות' },
    { key: 'people', label: 'אנשים' },
    { key: 'lastActivity', label: 'פעילות אחרונה' },
  ];

  /** התחומים שמופיעים ברשימה, לבחירה בסינון. */
  protected readonly industries = computed(() =>
    [
      ...new Set(
        this.store
          .employers()
          .map((company) => company.industry?.trim())
          .filter((industry): industry is string => !!industry),
      ),
    ].sort((a, b) => a.localeCompare(b, 'he')),
  );

  protected readonly filterActive = computed(
    () => this.query().trim() !== '' || this.industry() !== null,
  );

  protected readonly rows = computed<CatalogRow[]>(() => {
    const applications = this.applications.applications();
    const jobs = countJobsBy(applications, 'employerId');
    const people = countPeopleByOrganization(this.people.people());
    const lastActivity = lastActivityByOrganization(
      applications,
      lastActivityByJob(applications, this.activities.activities()),
      this.activities.activities(),
      this.people.people(),
    );

    const rows = this.store
      .employers()
      .filter(
        (company) =>
          matchesQuery(this.query(), company.name, company.industry) &&
          (this.industry() === null || company.industry?.trim() === this.industry()),
      )
      .map((company) => ({
        id: company.id,
        name: company.name,
        subtitle: company.industry,
        values: {
          jobs: countLabel(jobs.get(company.id)),
          people: countLabel(people.get(company.id)),
          lastActivity: dateLabel(lastActivity.get(company.id)),
        },
        sortValues: {
          jobs: jobs.get(company.id) ?? 0,
          people: people.get(company.id) ?? 0,
          lastActivity: lastActivity.get(company.id) ?? null,
        },
      }));
    return sortRows(rows, this.sort());
  });

  protected readonly summary = computed(() => {
    const count = this.store.employers().length;
    if (count === 0) {
      return 'כאן מרוכזות החברות שהגשת אליהן, עם המשרות ואנשי הקשר בכל אחת.';
    }
    return count === 1 ? 'חברה אחת ברשימה' : `${count} חברות ברשימה`;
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

  protected clearFilter(): void {
    this.query.set('');
    this.industry.set(null);
  }

  protected open(row: CatalogRow): void {
    this.router.navigate(['/companies', row.id]);
  }
}
