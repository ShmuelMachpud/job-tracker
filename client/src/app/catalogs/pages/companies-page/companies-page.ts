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
  selector: 'app-companies-page',
  styleUrl: '../catalog-list.scss',
  templateUrl: './companies-page.html',
})
export class CompaniesPage implements OnInit {
  protected readonly store = inject(OrganizationsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly recruiters = inject(RecruitersStore);
  private readonly dialogs = inject(CatalogDialogs);
  private readonly router = inject(Router);

  protected readonly query = signal('');

  protected readonly columns: CatalogColumn[] = [
    { key: 'jobs', label: 'משרות' },
    { key: 'contacts', label: 'אנשי קשר' },
  ];

  protected readonly rows = computed<CatalogRow[]>(() => {
    const jobs = countJobsBy(this.applications.applications(), 'companyId');
    const contacts = countContactsBy(this.recruiters.recruiters(), 'companyId');
    return this.store
      .employers()
      .filter((company) => matchesQuery(this.query(), company.name, company.industry))
      .map((company) => ({
        id: company.id,
        name: company.name,
        subtitle: company.industry,
        values: {
          jobs: jobsLabel(jobs.get(company.id) ?? NO_JOBS),
          contacts: contacts.has(company.id) ? String(contacts.get(company.id)) : null,
        },
      }));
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
    this.recruiters.ensureLoaded();
  }

  protected onQueryInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected open(row: CatalogRow): void {
    this.router.navigate(['/companies', row.id]);
  }

  protected add(): void {
    this.dialogs.organization(null, 'employer').subscribe();
  }
}
