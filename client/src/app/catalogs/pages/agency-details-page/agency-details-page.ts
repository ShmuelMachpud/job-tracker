import { Component, computed, inject, input, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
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
import {
  PersonFormDialog,
  PersonFormDialogData,
  PersonFormDialogResult,
} from '../../../people/components/person-form-dialog/person-form-dialog';
import { PeopleTable } from '../../../people/components/people-table/people-table';
import { countJobsByPerson } from '../../../people/logic/person-summary';
import { Person } from '../../../people/models/person';
import { PeopleStore } from '../../../people/state/people-store';
import { detachWarning } from '../../logic/catalog-summary';
import { Organization } from '../../models/catalog';
import { CatalogDialogs } from '../../state/catalog-dialogs';
import { OrganizationsStore } from '../../state/catalog-store';

/** חברת השמה אחת: הפרטים שלה, המגייסות שלה, והמשרות שעברו דרכה. */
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
  selector: 'app-agency-details-page',
  styleUrl: '../catalog-details.scss',
  templateUrl: './agency-details-page.html',
})
export class AgencyDetailsPage implements OnInit {
  /** מגיע מהכתובת /agencies/:id. */
  readonly id = input.required<string>();

  protected readonly store = inject(OrganizationsStore);
  protected readonly applications = inject(ApplicationsStore);
  protected readonly people = inject(PeopleStore);
  private readonly dialogs = inject(CatalogDialogs);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly agency = computed(() => this.store.byId().get(this.id()) ?? null);

  protected readonly jobs = computed(() =>
    this.applications.applications().filter((job) => job.agencyId === this.id()),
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

  protected edit(agency: Organization): void {
    const warning = detachWarning(this.jobs().length, this.contacts().length, 'ממנה');
    this.dialogs.organization(agency, 'agency', warning ?? undefined).subscribe((result) => {
      if (result === 'saved') {
        this.snackBar.open('השינויים נשמרו', 'סגור', { duration: 4000 });
      } else if (result === 'deleted') {
        this.applications.detach('agencyId', agency.id);
        this.people.detachOrganization(agency.id);
        this.snackBar.open(`${agency.name} נמחקה`, 'סגור', { duration: 4000 });
        this.router.navigate(['/agencies']);
      }
    });
  }

  /** מגייסת חדשה, כבר מקושרת לחברת ההשמה הזו. */
  protected addPerson(agency: Organization): void {
    this.dialog
      .open<PersonFormDialog, PersonFormDialogData, PersonFormDialogResult>(PersonFormDialog, {
        data: {
          person: null,
          initialAffiliation: 'employee',
          initialOrganizationName: agency.name,
        },
        width: '640px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((result) => {
        if (result?.kind === 'created') {
          this.snackBar.open(`${result.person.name} נוספה`, 'סגור', { duration: 4000 });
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

  protected telHref(phone: string): string {
    return `tel:${phone.replace(/[^\d+]/g, '')}`;
  }
}
