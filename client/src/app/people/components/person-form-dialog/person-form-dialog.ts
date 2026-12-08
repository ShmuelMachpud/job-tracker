import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';

import { ApplicationsStore } from '../../../applications/state/applications-store';
import { serverMessage } from '../../../catalogs/components/catalog-form-dialog/catalog-form-dialog';
import { NameField } from '../../../catalogs/components/name-field/name-field';
import { OrganizationsStore } from '../../../catalogs/state/catalog-store';
import { createPersonForm, toFormValue, toPersonRequest } from '../../forms/person-form';
import { countJobsByPerson, jobCountFor } from '../../logic/person-summary';
import { PERSON_KIND_LABELS, PERSON_KINDS, Person, PersonKind } from '../../models/person';
import { PeopleStore } from '../../state/people-store';

/** מה פותחים: null לאיש קשר חדש (אפשר עם ערכים התחלתיים), או איש קשר קיים לעריכה. */
export interface PersonFormDialogData {
  person: Person | null;
  initialName?: string;
  initialKind?: PersonKind;
  /** למשל כשמוסיפים מגייסת מתוך עמוד של חברת השמה. */
  initialAgencyName?: string;
  initialCompanyName?: string;
}

/** מה קרה בחלון. כשהחלון נסגר בלי פעולה, התוצאה היא undefined. */
export type PersonFormDialogResult =
  | { kind: 'created'; person: Person }
  | { kind: 'updated'; person: Person }
  | { kind: 'deleted'; person: Person };

type BusyState = 'idle' | 'saving' | 'deleting';

@Component({
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    NameField,
    ReactiveFormsModule,
  ],
  selector: 'app-person-form-dialog',
  styleUrl: './person-form-dialog.scss',
  templateUrl: './person-form-dialog.html',
})
export class PersonFormDialog {
  private readonly store = inject(PeopleStore);
  private readonly applications = inject(ApplicationsStore);
  protected readonly organizations = inject(OrganizationsStore);
  private readonly dialogRef =
    inject<MatDialogRef<PersonFormDialog, PersonFormDialogResult>>(MatDialogRef);
  private readonly data = inject<PersonFormDialogData>(MAT_DIALOG_DATA);

  /** המגייס שנערך, או null כשמוסיפים מגייס חדש. */
  protected readonly existing = this.data.person;

  protected readonly form = createPersonForm(inject(NonNullableFormBuilder));
  protected readonly kinds = PERSON_KINDS;
  protected readonly kindLabels = PERSON_KIND_LABELS;

  /** מגייסת בחברת השמה מקושרת לחברת השמה; כל השאר לחברה. */
  protected readonly kind = toSignal(this.form.controls.kind.valueChanges, {
    initialValue: this.form.controls.kind.value,
  });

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
    const existing = this.existing;
    if (existing) {
      this.form.setValue(
        toFormValue(
          existing,
          this.organizations.nameOf(existing.companyId),
          this.organizations.nameOf(existing.agencyId),
        ),
      );
    } else {
      this.form.patchValue({
        name: this.data.initialName?.trim() ?? '',
        kind: this.data.initialKind ?? 'internal',
        agencyName: this.data.initialAgencyName ?? '',
        companyName: this.data.initialCompanyName ?? '',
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
      : this.store.create(request);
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
