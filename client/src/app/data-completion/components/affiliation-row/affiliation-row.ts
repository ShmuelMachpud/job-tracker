import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';

import { serverMessage } from '../../../catalogs/components/catalog-form-dialog/catalog-form-dialog';
import { NameField } from '../../../catalogs/components/name-field/name-field';
import { emptyToNull } from '../../../catalogs/logic/catalog-names';
import { OrganizationsStore } from '../../../catalogs/state/catalog-store';
import {
  PERSON_AFFILIATION_LABELS,
  PERSON_AFFILIATIONS,
  Person,
  PersonAffiliation,
} from '../../../people/models/person';
import { AFFILIATION_GAP_LABELS, AffiliationGap } from '../../models/data-completion';
import { DataCompletionStore } from '../../state/data-completion-store';

/**
 * אדם שלא ידוע איפה הוא נמצא, או שעובד בארגון לא ידוע.
 * בוחרים איפה הוא נמצא, ולעובד בארגון גם את הארגון (חובה כאן, כי בלעדיו השיוך עדיין לא מלא).
 */
@Component({
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    NameField,
    ReactiveFormsModule,
    RouterLink,
  ],
  selector: 'app-affiliation-row',
  styleUrl: '../completion-row.scss',
  templateUrl: './affiliation-row.html',
})
export class AffiliationRow {
  readonly person = input.required<Person>();
  readonly gap = input.required<AffiliationGap>();

  private readonly store = inject(DataCompletionStore);
  protected readonly organizations = inject(OrganizationsStore);

  protected readonly affiliations = PERSON_AFFILIATIONS;
  protected readonly affiliationLabels = PERSON_AFFILIATION_LABELS;
  protected readonly gapLabels = AFFILIATION_GAP_LABELS;

  protected readonly affiliation = new FormControl<PersonAffiliation>('employee', {
    nonNullable: true,
  });
  protected readonly organization = new FormControl('', { nonNullable: true });

  private readonly chosen = toSignal(this.affiliation.valueChanges, {
    initialValue: this.affiliation.value,
  });
  protected readonly needsOrganization = computed(() => this.chosen() === 'employee');

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected save(): void {
    const isEmployee = this.affiliation.value === 'employee';
    const organizationName = isEmployee ? emptyToNull(this.organization.value) : null;
    if (isEmployee && !organizationName) {
      this.error.set('לעובד בארגון צריך למלא את הארגון');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.store
      .fixPerson(this.person().id, {
        affiliation: this.affiliation.value,
        organizationId: null,
        organizationName,
      })
      .subscribe({
        next: () => this.saving.set(false),
        error: (error: unknown) => {
          this.saving.set(false);
          this.error.set(serverMessage(error) ?? 'השמירה נכשלה. אפשר לנסות שוב.');
        },
      });
  }
}
