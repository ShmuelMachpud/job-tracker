import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { FollowUpEntry, followUpKey } from '../../logic/follow-up-entries';
import { channelContactId } from '../../logic/contacts';
import { jobTitle } from '../../logic/job-labels';
import { JobApplication } from '../../models/job-application';
import { Person } from '../../../people/models/person';

@Component({
  imports: [MatIconModule],
  selector: 'app-follow-up-list',
  styleUrl: './follow-up-list.scss',
  templateUrl: './follow-up-list.html',
})
export class FollowUpList {
  readonly items = input.required<FollowUpEntry[]>();
  /** כדי לזהות משרה בלי שם חברה לפי המגייס שדרכו הוגשה. */
  readonly people = input<ReadonlyMap<string, Person>>(new Map());
  readonly selected = output<JobApplication>();
  readonly personSelected = output<Person>();

  protected readonly key = followUpKey;

  protected select(entry: FollowUpEntry): void {
    if (entry.kind === 'application') {
      this.selected.emit(entry.followUp.application);
    } else {
      this.personSelected.emit(entry.followUp.person);
    }
  }

  protected title(entry: FollowUpEntry): string {
    if (entry.kind === 'person') {
      return entry.followUp.person.name;
    }
    const application = entry.followUp.application;
    const contactId = channelContactId(application);
    const person = contactId ? this.people().get(contactId) : undefined;
    return jobTitle(application, person?.name ?? null);
  }

  protected describe(entry: FollowUpEntry): string {
    const reason = entry.followUp.reason;

    if (reason.kind === 'waiting') {
      return `${formatDays(reason.days)} בלי תגובה`;
    }
    if (reason.kind === 'silent') {
      return `${formatDays(reason.days)} בלי קשר, ויש משרות פעילות`;
    }

    const action = reason.action ?? 'פעולה הבאה';
    return reason.daysLate === 0
      ? `${action} · היום`
      : `${action} · באיחור של ${formatDays(reason.daysLate)}`;
  }
}

function formatDays(days: number): string {
  if (days === 1) {
    return 'יום';
  }
  if (days === 2) {
    return 'יומיים';
  }
  return `${days} ימים`;
}
