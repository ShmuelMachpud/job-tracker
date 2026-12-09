import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';

import { ActivitiesStore } from '../../activities/state/activities-store';
import { ApplicationsStore } from '../../applications/state/applications-store';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { AppShell } from '../../layout/app-shell/app-shell';
import { PeopleTable } from '../components/people-table/people-table';
import { connectionOf, connectionsByPerson } from '../logic/linkedin-connection';
import {
  countJobsByPerson,
  DEFAULT_PERSON_SORT,
  EMPTY_PERSON_FILTER,
  filterPeople,
  isPersonFilterActive,
  PERSON_PLACEMENT_LABELS,
  PERSON_PLACEMENTS,
  PersonFilter,
  PersonFilterContext,
  sortPeople,
} from '../logic/person-summary';
import { LINKEDIN_CONNECTION_LABELS, LINKEDIN_CONNECTIONS, Person } from '../models/person';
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
  protected readonly organizations = inject(OrganizationsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly activities = inject(ActivitiesStore);
  private readonly router = inject(Router);

  protected readonly placements = PERSON_PLACEMENTS;
  protected readonly placementLabels = PERSON_PLACEMENT_LABELS;
  protected readonly connectionValues = LINKEDIN_CONNECTIONS;
  protected readonly connectionLabels = LINKEDIN_CONNECTION_LABELS;

  /** מצב החיבור בלינקדאין, מחושב מהפעולות שבזיכרון. */
  protected readonly connections = computed(() =>
    connectionsByPerson(this.activities.activities()),
  );

  /** המספרים מחושבים מהמשרות שבזיכרון, ולכן מתעדכנים מיד כשמקשרים משרה. */
  protected readonly jobCounts = computed(() =>
    countJobsByPerson(this.applications.applications()),
  );

  protected readonly filter = signal(EMPTY_PERSON_FILTER);
  protected readonly filterActive = computed(() => isPersonFilterActive(this.filter()));

  /** המיון שנבחר בלחיצה על כותרת. ברירת המחדל: הקשר האחרון למעלה. */
  protected readonly sort = signal(DEFAULT_PERSON_SORT);

  private readonly filterContext: PersonFilterContext = {
    orgOf: this.store.orgOf,
    organizationTypeOf: (person) =>
      person.organizationId
        ? (this.organizations.byId().get(person.organizationId)?.type ?? null)
        : null,
    connectionOf: (person) => connectionOf(person, this.connections()),
  };

  protected readonly visiblePeople = computed(() =>
    sortPeople(filterPeople(this.store.people(), this.filter(), this.filterContext), this.sort(), {
      jobCounts: this.jobCounts(),
      connectionOf: this.filterContext.connectionOf,
    }),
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
    this.activities.ensureLoaded();
  }

  protected onQueryInput(event: Event): void {
    this.setFilter({ query: (event.target as HTMLInputElement).value });
  }

  protected setFilter(change: Partial<PersonFilter>): void {
    this.filter.update((current) => ({ ...current, ...change }));
  }

  protected clearFilter(): void {
    this.filter.set(EMPTY_PERSON_FILTER);
  }

  protected openDetails(person: Person): void {
    this.router.navigate(['/people', person.id]);
  }
}
