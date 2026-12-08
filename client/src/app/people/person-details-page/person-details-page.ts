import { DatePipe } from '@angular/common';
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
} from '../../applications/components/applications-table/applications-table';
import { CompanyAvatar } from '../../applications/components/company-avatar/company-avatar';
import { JobApplication } from '../../applications/models/job-application';
import { ApplicationsStore } from '../../applications/state/applications-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import {
  PersonFormDialog,
  PersonFormDialogData,
  PersonFormDialogResult,
} from '../components/person-form-dialog/person-form-dialog';
import { InteractionForm } from '../components/interaction-form/interaction-form';
import { InteractionTimeline } from '../components/interaction-timeline/interaction-timeline';
import { interactionsFor } from '../logic/interactions';
import { personSubtitle } from '../logic/person-summary';
import { hasPerson } from '../../applications/logic/job-people';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { Person } from '../models/person';
import { InteractionsStore } from '../state/interactions-store';
import { PeopleStore } from '../state/people-store';

@Component({
  imports: [
    AppShell,
    ApplicationsTable,
    CompanyAvatar,
    DatePipe,
    InteractionForm,
    InteractionTimeline,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    RouterLink,
  ],
  selector: 'app-person-details-page',
  styleUrl: './person-details-page.scss',
  templateUrl: './person-details-page.html',
})
export class PersonDetailsPage implements OnInit {
  /** מגיע מהכתובת /people/:id. */
  readonly id = input.required<string>();

  protected readonly store = inject(PeopleStore);
  protected readonly applications = inject(ApplicationsStore);
  protected readonly interactions = inject(InteractionsStore);
  private readonly organizations = inject(OrganizationsStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected subtitle(person: Person): string {
    return personSubtitle(person, this.store.orgOf(person));
  }

  /** הארגון שבו האדם עובד, עם הקישור לעמוד שלו: חברת השמה או חברה. */
  protected orgLink(person: Person): { type: string; label: string; link: string[] } | null {
    const organization = person.organizationId
      ? this.organizations.byId().get(person.organizationId)
      : undefined;
    if (!organization) {
      return null;
    }
    const isAgency = organization.type === 'agency';
    return {
      type: isAgency ? 'חברת השמה' : 'חברה',
      label: organization.name,
      link: [isAgency ? '/agencies' : '/companies', organization.id],
    };
  }

  protected readonly person = computed(() => this.store.byId().get(this.id()) ?? null);

  protected readonly jobs = computed(() =>
    this.applications.applications().filter((job) => hasPerson(job, this.id())),
  );

  protected readonly log = computed(() =>
    interactionsFor(this.interactions.interactions(), { personId: this.id() }),
  );

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.applications.ensureLoaded();
    this.interactions.ensureLoaded();
  }

  protected edit(person: Person): void {
    this.dialog
      .open<PersonFormDialog, PersonFormDialogData, PersonFormDialogResult>(PersonFormDialog, {
        data: { person },
        width: '640px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((result) => {
        if (result?.kind === 'updated') {
          this.snackBar.open('השינויים נשמרו', 'סגור', { duration: 4000 });
        } else if (result?.kind === 'deleted') {
          this.snackBar.open(`${result.person.name} נמחק`, 'סגור', { duration: 4000 });
          this.router.navigate(['/people']);
        }
      });
  }

  protected openJob(application: JobApplication): void {
    this.router.navigate(['/jobs', application.id]);
  }

  protected onStatusChange({ id, status }: StatusChangeEvent): void {
    this.applications.changeStatus(id, status);
  }

  /** הקישור ל־tel: בלי רווחים ומקפים, שחלק מהטלפונים לא מבינים. */
  protected telHref(phone: string): string {
    return `tel:${phone.replace(/[^\d+]/g, '')}`;
  }
}
