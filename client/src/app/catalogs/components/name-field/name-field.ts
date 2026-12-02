import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { matchByName, normalizeName } from '../../logic/catalog-names';

/**
 * שדה שם עם השלמה מרשימה מנוהלת (חברות, חברות השמה).
 * בוחרים מהרשימה, או מקלידים שם חדש: בשמירה השרת מקשר לפריט קיים באותו שם, או יוצר חדש.
 */
@Component({
  imports: [MatAutocompleteModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  selector: 'app-name-field',
  styleUrl: './name-field.scss',
  templateUrl: './name-field.html',
})
export class NameField implements OnInit {
  readonly control = input.required<FormControl<string>>();
  readonly label = input.required<string>();
  readonly items = input.required<readonly { id: string; name: string }[]>();
  readonly placeholder = input('');
  /** למשל "חברה חדשה: תיווסף לרשימה בשמירה". */
  readonly newHint = input('');
  /** ההודעה כשהשדה חובה וריק. */
  readonly requiredError = input('');

  private readonly destroyRef = inject(DestroyRef);
  private readonly typed = signal('');

  protected readonly options = computed(() => matchByName(this.items(), this.typed()));

  /** שם שהוקלד ולא קיים ברשימה: יתווסף כפריט חדש בשמירה. */
  protected readonly isNew = computed(() => {
    const value = normalizeName(this.typed());
    return value !== '' && !this.items().some((item) => normalizeName(item.name) === value);
  });

  ngOnInit(): void {
    const control = this.control();
    this.typed.set(control.value);
    control.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.typed.set(value));
  }
}
