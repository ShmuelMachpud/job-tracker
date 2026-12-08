import { DatePipe } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { MatTableModule } from '@angular/material/table';

import { CompanyAvatar } from '../../../applications/components/company-avatar/company-avatar';
import { jobCountFor, PersonJobCount, personSubtitle } from '../../logic/person-summary';
import { PERSON_KIND_LABELS, Person } from '../../models/person';
import { PeopleStore } from '../../state/people-store';

@Component({
  imports: [CompanyAvatar, DatePipe, MatTableModule],
  selector: 'app-people-table',
  styleUrl: './people-table.scss',
  templateUrl: './people-table.html',
})
export class PeopleTable {
  readonly people = input.required<Person[]>();
  readonly jobCounts = input.required<ReadonlyMap<string, PersonJobCount>>();
  readonly rowSelected = output<Person>();

  protected readonly columns = ['person', 'jobs', 'lastContact', 'nextAction'];
  protected readonly kindLabels = PERSON_KIND_LABELS;

  protected jobs(person: Person): PersonJobCount {
    return jobCountFor(this.jobCounts(), person.id);
  }

  protected activeLabel(active: number): string {
    if (active === 0) {
      return 'אין פעילות';
    }
    return active === 1 ? 'פעילה אחת' : `${active} פעילות`;
  }

  private readonly store = inject(PeopleStore);

  protected subtitle(person: Person): string {
    return personSubtitle(person, this.store.orgOf(person));
  }

  protected rowLabel(person: Person): string {
    return `${person.name}, ${this.kindLabels[person.kind]}. לחץ לפרטים`;
  }
}
