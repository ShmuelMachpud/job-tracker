import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, model, output } from '@angular/core';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';

import { CompanyAvatar } from '../../../applications/components/company-avatar/company-avatar';
import { SortState } from '../../../common/logic/sorting';
import { connectionOf } from '../../logic/linkedin-connection';
import {
  jobCountFor,
  PersonJobCount,
  PersonSortColumn,
  personSubtitle,
} from '../../logic/person-summary';
import { LINKEDIN_CONNECTION_LABELS, LinkedInConnection, Person } from '../../models/person';
import { PeopleStore } from '../../state/people-store';

@Component({
  imports: [CompanyAvatar, DatePipe, MatSortModule, MatTableModule],
  selector: 'app-people-table',
  styleUrl: './people-table.scss',
  templateUrl: './people-table.html',
})
export class PeopleTable {
  readonly people = input.required<Person[]>();
  readonly jobCounts = input.required<ReadonlyMap<string, PersonJobCount>>();
  readonly rowSelected = output<Person>();

  /** מצב החיבור בלינקדאין של כל אדם, מהפעולות. בלי זה אין עמודת "לינקדאין". */
  readonly connections = input<ReadonlyMap<string, LinkedInConnection> | null>(null);

  /** המיון שנבחר. בלי מיון (למשל בעמוד של ארגון) הכותרות לא לחיצות. */
  readonly sort = model<SortState<PersonSortColumn> | null>(null);

  private readonly store = inject(PeopleStore);

  protected readonly columns = computed(() =>
    [
      'person',
      this.connections() ? 'connection' : null,
      'jobs',
      'lastContact',
      'nextAction',
    ].filter((column): column is string => column !== null),
  );

  protected jobs(person: Person): PersonJobCount {
    return jobCountFor(this.jobCounts(), person.id);
  }

  protected activeLabel(active: number): string {
    if (active === 0) {
      return 'אין פעילות';
    }
    return active === 1 ? 'פעילה אחת' : `${active} פעילות`;
  }

  /** "מחוברים", "נשלחה בקשה" או "לא מחוברים". null למי שאין לו לינקדאין. */
  protected connectionLabel(person: Person): string | null {
    const connections = this.connections();
    const connection = connections ? connectionOf(person, connections) : null;
    return connection ? LINKEDIN_CONNECTION_LABELS[connection] : null;
  }

  protected connectionClass(person: Person): string {
    const connections = this.connections();
    return connections ? (connectionOf(person, connections) ?? '') : '';
  }

  protected subtitle(person: Person): string {
    return personSubtitle(person, this.store.orgOf(person));
  }

  protected rowLabel(person: Person): string {
    const subtitle = this.subtitle(person);
    return subtitle ? `${person.name}, ${subtitle}. לחץ לפרטים` : `${person.name}. לחץ לפרטים`;
  }

  /** לחיצה על כותרת עמודה. ביטול המיון כבוי, ולכן תמיד יש כיוון. */
  protected onSortChange({ active, direction }: Sort): void {
    if (direction !== '') {
      this.sort.set({ column: active as PersonSortColumn, direction });
    }
  }
}
