import { Component, computed, inject, input, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';

import {
  ApplicationsTable,
  StatusChangeEvent,
} from '../../../applications/components/applications-table/applications-table';
import { CompanyAvatar } from '../../../applications/components/company-avatar/company-avatar';
import { JobApplication } from '../../../applications/models/job-application';
import { ApplicationsStore } from '../../../applications/state/applications-store';
import { AppShell } from '../../../layout/app-shell/app-shell';
import { RecruitersTable } from '../../../recruiters/components/recruiters-table/recruiters-table';
import { countJobsByRecruiter } from '../../../recruiters/logic/recruiter-summary';
import { Recruiter } from '../../../recruiters/models/recruiter';
import { RecruitersStore } from '../../../recruiters/state/recruiters-store';
import { detachWarning } from '../../logic/catalog-summary';
import { Organization } from '../../models/catalog';
import { CatalogDialogs } from '../../state/catalog-dialogs';
import { OrganizationsStore } from '../../state/catalog-store';

/** חברה אחת: הפרטים שלה, המשרות שלי בה, ואנשי הקשר שעובדים בה. */
@Component({
  imports: [
    AppShell,
    ApplicationsTable,
    CompanyAvatar,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    RecruitersTable,
    RouterLink,
  ],
  selector: 'app-company-details-page',
  styleUrl: '../catalog-details.scss',
  templateUrl: './company-details-page.html',
})
export class CompanyDetailsPage implements OnInit {
  /** מגיע מהכתובת /companies/:id. */
  readonly id = input.required<string>();

  protected readonly store = inject(OrganizationsStore);
  protected readonly applications = inject(ApplicationsStore);
  protected readonly recruiters = inject(RecruitersStore);
  private readonly dialogs = inject(CatalogDialogs);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly company = computed(() => this.store.byId().get(this.id()) ?? null);

  protected readonly jobs = computed(() =>
    this.applications.applications().filter((job) => job.companyId === this.id()),
  );

  protected readonly contacts = computed(() =>
    this.recruiters.recruiters().filter((recruiter) => recruiter.companyId === this.id()),
  );

  protected readonly contactJobCounts = computed(() =>
    countJobsByRecruiter(this.applications.applications()),
  );

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.applications.ensureLoaded();
    this.recruiters.ensureLoaded();
  }

  protected edit(company: Organization): void {
    const warning = detachWarning(this.jobs().length, this.contacts().length, 'ממנה');
    this.dialogs.organization(company, 'employer', warning ?? undefined).subscribe((result) => {
      if (result === 'saved') {
        const updated = this.store.byId().get(company.id);
        if (updated) {
          this.applications.renameCompany(company.id, updated.name);
        }
        this.snackBar.open('השינויים נשמרו', 'סגור', { duration: 4000 });
      } else if (result === 'deleted') {
        this.applications.detach('companyId', company.id);
        this.recruiters.detach('companyId', company.id);
        this.snackBar.open(`${company.name} נמחקה`, 'סגור', { duration: 4000 });
        this.router.navigate(['/companies']);
      }
    });
  }

  protected openJob(application: JobApplication): void {
    this.router.navigate(['/jobs', application.id]);
  }

  protected openContact(recruiter: Recruiter): void {
    this.router.navigate(['/contacts', recruiter.id]);
  }

  protected onStatusChange({ id, status }: StatusChangeEvent): void {
    this.applications.changeStatus(id, status);
  }
}
