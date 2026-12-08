import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';

import { ApplicationsStore } from '../../../applications/state/applications-store';
import { AppShell } from '../../../layout/app-shell/app-shell';
import { RecruitersStore } from '../../../recruiters/state/recruiters-store';
import {
  CatalogColumn,
  CatalogRow,
  CatalogTable,
} from '../../components/catalog-table/catalog-table';
import {
  countContactsBy,
  countJobsBy,
  jobsLabel,
  matchesQuery,
  NO_JOBS,
} from '../../logic/catalog-summary';
import { CatalogDialogs } from '../../state/catalog-dialogs';
import { OrganizationsStore } from '../../state/catalog-store';

@Component({
  imports: [
    AppShell,
    CatalogTable,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  selector: 'app-agencies-page',
  styleUrl: '../catalog-list.scss',
  templateUrl: './agencies-page.html',
})
export class AgenciesPage implements OnInit {
  protected readonly store = inject(OrganizationsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly recruiters = inject(RecruitersStore);
  private readonly dialogs = inject(CatalogDialogs);
  private readonly router = inject(Router);

  protected readonly query = signal('');

  protected readonly columns: CatalogColumn[] = [
    { key: 'jobs', label: 'משרות' },
    { key: 'contacts', label: 'מגייסות' },
  ];

  protected readonly rows = computed<CatalogRow[]>(() => {
    const jobs = countJobsBy(this.applications.applications(), 'agencyId');
    const contacts = countContactsBy(this.recruiters.recruiters(), 'agencyId');
    return this.store
      .agencies()
      .filter((agency) => matchesQuery(this.query(), agency.name))
      .map((agency) => ({
        id: agency.id,
        name: agency.name,
        subtitle: agency.website,
        values: {
          jobs: jobsLabel(jobs.get(agency.id) ?? NO_JOBS),
          contacts: contacts.has(agency.id) ? String(contacts.get(agency.id)) : null,
        },
      }));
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
    this.recruiters.ensureLoaded();
  }

  protected onQueryInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected open(row: CatalogRow): void {
    this.router.navigate(['/agencies', row.id]);
  }

  protected add(): void {
    this.dialogs.organization(null, 'agency').subscribe();
  }
}
