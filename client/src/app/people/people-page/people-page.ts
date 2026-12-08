import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';

import { ApplicationsStore } from '../../applications/state/applications-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import {
  PersonFormDialog,
  PersonFormDialogData,
  PersonFormDialogResult,
} from '../components/person-form-dialog/person-form-dialog';
import { PeopleTable } from '../components/people-table/people-table';
import {
  countJobsByPerson,
  EMPTY_PERSON_FILTER,
  filterPeople,
  isPersonFilterActive,
} from '../logic/person-summary';
import {
  PERSON_AFFILIATION_LABELS,
  PERSON_AFFILIATIONS,
  Person,
  PersonAffiliation,
} from '../models/person';
import { PeopleStore } from '../state/people-store';

@Component({
  imports: [
    AppShell,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    PeopleTable,
  ],
  selector: 'app-people-page',
  styleUrl: './people-page.scss',
  templateUrl: './people-page.html',
})
export class PeoplePage implements OnInit {
  protected readonly store = inject(PeopleStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly affiliations = PERSON_AFFILIATIONS;
  protected readonly affiliationLabels = PERSON_AFFILIATION_LABELS;

  protected readonly filter = signal(EMPTY_PERSON_FILTER);
  protected readonly filterActive = computed(() => isPersonFilterActive(this.filter()));
  protected readonly visiblePeople = computed(() =>
    filterPeople(this.store.people(), this.filter(), this.store.orgOf),
  );

  /** המספרים מחושבים מהמשרות שבזיכרון, ולכן מתעדכנים מיד כשמקשרים משרה. */
  protected readonly jobCounts = computed(() =>
    countJobsByPerson(this.applications.applications()),
  );

  protected readonly summary = computed(() => {
    const count = this.store.people().length;
    if (count === 0) {
      return 'כאן שומרים את אנשי הקשר: מגייסות, מנהלים מגייסים ועובדים שמעבירים קורות חיים.';
    }
    return count === 1 ? 'איש קשר אחד ברשימה' : `${count} אנשי קשר ברשימה`;
  });

  ngOnInit(): void {
    this.store.ensureLoaded();
    this.applications.ensureLoaded();
  }

  protected onQueryInput(event: Event): void {
    const query = (event.target as HTMLInputElement).value;
    this.filter.update((current) => ({ ...current, query }));
  }

  protected onAffiliationChange(affiliation: PersonAffiliation | null): void {
    this.filter.update((current) => ({ ...current, affiliation }));
  }

  protected clearFilter(): void {
    this.filter.set(EMPTY_PERSON_FILTER);
  }

  protected openDetails(person: Person): void {
    this.router.navigate(['/people', person.id]);
  }

  protected add(): void {
    this.dialog
      .open<PersonFormDialog, PersonFormDialogData, PersonFormDialogResult>(PersonFormDialog, {
        data: { person: null },
        width: '640px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((result) => {
        if (result?.kind === 'created') {
          this.openDetails(result.person);
        }
      });
  }
}
