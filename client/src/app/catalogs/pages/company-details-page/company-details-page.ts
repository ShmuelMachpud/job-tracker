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
import { PeopleTable } from '../../../people/components/people-table/people-table';
import { countJobsByPerson } from '../../../people/logic/person-summary';
import { Person } from '../../../people/models/person';
import { PeopleStore } from '../../../people/state/people-store';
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
    PeopleTable,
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
  protected readonly people = inject(PeopleStore);
  private readonly dialogs = inject(CatalogDialogs);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly company = computed(() => this.store.byId().get(this.id()) ?? null);

  protected readonly jobs = computed(() =>
    this.applications.applications().filter((job) => job.employerId === this.id()),
  );

  protected readonly contacts = computed(() =>
    this.people.people().filter((person) => person.organizationId === this.id()),
  );

  protected readonly contactJobCounts = computed(() =>
    countJobsByPerson(this.applications.applications()),
  );

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.applications.ensureLoaded();
    this.people.ensureLoaded();
  }

  protected edit(company: Organization): void {
    const warning = detachWarning(this.jobs().length, this.contacts().length, 'ממנה');
    this.dialogs.organization(company, 'employer', warning ?? undefined).subscribe((result) => {
      if (result === 'saved') {
        const updated = this.store.byId().get(company.id);
        if (updated) {
          this.applications.renameEmployer(company.id, updated.name);
        }
        this.snackBar.open('השינויים נשמרו', 'סגור', { duration: 4000 });
      } else if (result === 'deleted') {
        this.applications.detach('employerId', company.id);
        this.people.detachOrganization(company.id);
        this.snackBar.open(`${company.name} נמחקה`, 'סגור', { duration: 4000 });
        this.router.navigate(['/companies']);
      }
    });
  }

  protected openJob(application: JobApplication): void {
    this.router.navigate(['/jobs', application.id]);
  }

  protected openContact(person: Person): void {
    this.router.navigate(['/people', person.id]);
  }

  protected onStatusChange({ id, status }: StatusChangeEvent): void {
    this.applications.changeStatus(id, status);
  }
}
