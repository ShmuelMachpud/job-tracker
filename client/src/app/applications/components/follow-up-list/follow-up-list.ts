import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';

import { FollowUpEntry, followUpKey } from '../../logic/follow-up-entries';
import { mainPersonId } from '../../logic/job-people';
import { jobTitle } from '../../logic/job-labels';
import { JobApplication } from '../../models/job-application';
import { Person } from '../../../people/models/person';

/** בכמה ימים אפשר לדחות פעולה הבאה, מהיום. */
export const SNOOZE_OPTIONS = [
  { days: 1, label: 'למחר' },
  { days: 3, label: 'בעוד 3 ימים' },
  { days: 7, label: 'בעוד שבוע' },
] as const;

/** דחייה של פריט ברשימה: הפעולה הבאה עוברת ל־days ימים מהיום. */
export interface FollowUpSnooze {
  entry: FollowUpEntry;
  days: number;
}

@Component({
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule],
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
  /** "בוצע": לנקות את הפעולה הבאה. */
  readonly completed = output<FollowUpEntry>();
  readonly snoozed = output<FollowUpSnooze>();

  protected readonly key = followUpKey;
  protected readonly snoozeOptions = SNOOZE_OPTIONS;

  /** "בוצע" ו"דחייה" רק לפריט שיש בו פעולה הבאה שהגיע זמנה. */
  protected hasNextAction(entry: FollowUpEntry): boolean {
    return entry.followUp.reason.kind === 'nextActionDue';
  }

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
    const contactId = mainPersonId(application);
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
