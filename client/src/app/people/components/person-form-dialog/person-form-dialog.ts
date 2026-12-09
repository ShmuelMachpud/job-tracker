import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { catchError, map, Observable, of, switchMap } from 'rxjs';

import {
  ACTIVITY_CHANNEL_LABELS,
  ACTIVITY_CHANNELS,
  ACTIVITY_TYPE_LABELS,
} from '../../../activities/models/activity';
import { ActivitiesStore } from '../../../activities/state/activities-store';

import { ApplicationsStore } from '../../../applications/state/applications-store';
import { serverMessage } from '../../../catalogs/components/catalog-form-dialog/catalog-form-dialog';
import { NameField } from '../../../catalogs/components/name-field/name-field';
import { OrganizationsStore } from '../../../catalogs/state/catalog-store';
import {
  createFirstActivityForm,
  createPersonForm,
  FIRST_ACTIVITY_TYPES,
  toFirstActivityRequest,
  toFormValue,
  toPersonRequest,
} from '../../forms/person-form';
import { DUPLICATE_BY_LABELS, findPersonDuplicates } from '../../logic/person-duplicates';
import { countJobsByPerson, jobCountFor } from '../../logic/person-summary';
import {
  PERSON_AFFILIATION_LABELS,
  PERSON_AFFILIATIONS,
  Person,
  PersonAffiliation,
} from '../../models/person';
import { PeopleStore } from '../../state/people-store';

/** מה פותחים: null לאיש קשר חדש (אפשר עם ערכים התחלתיים), או איש קשר קיים לעריכה. */
export interface PersonFormDialogData {
  person: Person | null;
  initialName?: string;
  initialAffiliation?: PersonAffiliation;
  /** למשל כשמוסיפים מגייסת מתוך עמוד של חברת השמה. */
  initialOrganizationName?: string;
}

/** מה קרה בחלון. כשהחלון נסגר בלי פעולה, התוצאה היא undefined. */
export type PersonFormDialogResult =
  | { kind: 'created'; person: Person }
  | { kind: 'updated'; person: Person }
  | { kind: 'deleted'; person: Person };

type BusyState = 'idle' | 'saving' | 'deleting';

/**
 * הוספה ועריכה של אדם.
 * כשהשם או הלינקדאין כבר קיימים אצל אדם אחר, מוצגת אזהרה עם קישור אליו (השמירה לא נחסמת).
 * באדם חדש אפשר לרשום מיד גם פעולה ראשונה מולו, כי אדם חדש כמעט תמיד מתווסף בגלל פעולה.
 */
@Component({
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    NameField,
    ReactiveFormsModule,
    RouterLink,
  ],
  selector: 'app-person-form-dialog',
  styleUrl: './person-form-dialog.scss',
  templateUrl: './person-form-dialog.html',
})
export class PersonFormDialog {
  private readonly store = inject(PeopleStore);
  private readonly activities = inject(ActivitiesStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly organizations = inject(OrganizationsStore);
  private readonly dialogRef =
    inject<MatDialogRef<PersonFormDialog, PersonFormDialogResult>>(MatDialogRef);
  private readonly data = inject<PersonFormDialogData>(MAT_DIALOG_DATA);

  /** האדם שנערך, או null כשמוסיפים אדם חדש. */
  protected readonly existing = this.data.person;

  protected readonly form = createPersonForm(inject(NonNullableFormBuilder));
  protected readonly firstActivity = createFirstActivityForm(inject(NonNullableFormBuilder));
  protected readonly affiliations = PERSON_AFFILIATIONS;
  protected readonly affiliationLabels = PERSON_AFFILIATION_LABELS;

  /** רק לעובד בארגון בוחרים ארגון. */
  protected readonly affiliation = toSignal(this.form.controls.affiliation.valueChanges, {
    initialValue: this.form.controls.affiliation.value,
  });

  protected readonly firstActivityTypes = FIRST_ACTIVITY_TYPES;
  protected readonly activityTypeLabels = ACTIVITY_TYPE_LABELS;
  protected readonly channels = ACTIVITY_CHANNELS;
  protected readonly channelLabels = ACTIVITY_CHANNEL_LABELS;

  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly duplicateLabels = DUPLICATE_BY_LABELS;

  /** אנשים קיימים עם אותו שם או אותו לינקדאין. */
  protected readonly duplicates = computed(() => {
    const { name, linkedIn } = this.value();
    return findPersonDuplicates(
      this.store.people(),
      { name: name ?? '', linkedIn: linkedIn ?? '' },
      this.existing?.id ?? null,
    );
  });

  protected readonly firstActivityEnabled = toSignal(
    this.firstActivity.controls.enabled.valueChanges,
    { initialValue: false },
  );

  protected readonly busy = signal<BusyState>('idle');
  protected readonly confirmingDelete = signal(false);
  protected readonly error = signal<string | null>(null);

  /** כמה משרות יתנתקו אם איש הקשר יימחק. */
  private readonly linkedJobs = computed(() =>
    this.existing
      ? jobCountFor(countJobsByPerson(this.applications.applications()), this.existing.id).total
      : 0,
  );

  protected readonly deleteLabel = computed(() => {
    if (this.busy() === 'deleting') {
      return 'מוחק...';
    }
    if (!this.confirmingDelete()) {
      return 'מחיקה';
    }
    const jobs = this.linkedJobs();
    if (jobs === 0) {
      return 'בטוח? לחץ שוב למחיקה';
    }
    const detached = jobs === 1 ? 'משרה אחת תתנתק' : `${jobs} משרות יתנתקו`;
    return `בטוח? ${detached} ממנו. לחץ שוב למחיקה`;
  });

  constructor() {
    this.organizations.ensureLoaded();
    this.store.ensureLoaded();
    const existing = this.existing;
    if (existing) {
      this.form.setValue(toFormValue(existing, this.organizations.nameOf(existing.organizationId)));
    } else {
      this.form.patchValue({
        name: this.data.initialName?.trim() ?? '',
        affiliation: this.data.initialAffiliation ?? 'employee',
        organizationName: this.data.initialOrganizationName ?? '',
      });
    }
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const request = toPersonRequest(this.form.getRawValue());
    const existing = this.existing;
    const save$: Observable<Person> = existing
      ? this.store.update(existing.id, request)
      : this.store.create(request).pipe(switchMap((person) => this.addFirstActivity(person)));
    const kind = existing ? 'updated' : 'created';

    this.start('saving');
    save$.subscribe({
      next: (person) => this.dialogRef.close({ kind, person }),
      error: (error: unknown) =>
        this.fail(
          serverMessage(error) ?? 'השמירה נכשלה. הפרטים שמילאת נשמרו בחלון, אפשר לנסות שוב.',
        ),
    });
  }

  /** הקישור לאדם הקיים סוגר את החלון (וגם חלון משרה שמתחתיו, אם נפתח ממנו) ועובר לעמוד שלו. */
  protected openExisting(): void {
    this.dialog.closeAll();
  }

  /**
   * רושם את הפעולה הראשונה, אם ביקשו. אם היא נכשלת, האדם כבר נשמר:
   * החלון נסגר כרגיל, ומוצגת הודעה שאת הפעולה צריך לרשום שוב בעמוד שלו.
   */
  private addFirstActivity(person: Person): Observable<Person> {
    const request = toFirstActivityRequest(this.firstActivity.getRawValue(), person);
    if (!request) {
      return of(person);
    }
    return this.activities.create(request).pipe(
      map(() => person),
      catchError(() => {
        this.snackBar.open(
          `${person.name} נשמר, אבל הפעולה הראשונה לא נשמרה. אפשר לרשום אותה בעמוד שלו.`,
          'סגור',
          { duration: 6000 },
        );
        return of(person);
      }),
    );
  }

  /** לחיצה ראשונה מבקשת אישור (ואומרת כמה משרות יתנתקו), לחיצה שנייה מוחקת. */
  protected delete(): void {
    const existing = this.existing;
    if (!existing) {
      return;
    }

    if (!this.confirmingDelete()) {
      this.confirmingDelete.set(true);
      return;
    }

    this.start('deleting');
    this.store.delete(existing.id).subscribe({
      next: () => this.dialogRef.close({ kind: 'deleted', person: existing }),
      error: () => this.fail('המחיקה נכשלה. אפשר לנסות שוב.'),
    });
  }

  private start(state: BusyState): void {
    this.busy.set(state);
    this.error.set(null);
  }

  private fail(message: string): void {
    this.busy.set('idle');
    this.confirmingDelete.set(false);
    this.error.set(message);
  }
}
