import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

/** שדה בטופס של רשימה מנוהלת. */
export interface CatalogField {
  key: string;
  label: string;
  type: 'text' | 'url' | 'email' | 'tel' | 'textarea' | 'select' | 'toggle';
  required?: boolean;
  placeholder?: string;
  /** לשדה בחירה. */
  options?: readonly { value: string; label: string }[];
  /** שדה ברוחב מלא. */
  full?: boolean;
  /**
   * מתי השדה מוצג, לפי שאר הערכים (למשל עמוד קריירה רק לחברה מעסיקה).
   * שדה מוסתר נשלח ריק. בלי תנאי, השדה תמיד מוצג.
   */
  visibleWhen?: (value: CatalogFormValue) => boolean;
}

/** פריט קיים עם אותו שם, להצגת אזהרה עם קישור אליו. */
export interface CatalogDuplicate {
  name: string;
  link: string[];
}

/** ערכי הטופס: טקסט, או כן/לא לשדה toggle. */
export type CatalogFormValue = Record<string, string | boolean | null>;

export interface CatalogFormDialogData {
  /** למשל "חברה". */
  itemLabel: string;
  fields: readonly CatalogField[];
  /** הערכים הקיימים לעריכה, או null לפריט חדש. */
  existing: CatalogFormValue | null;
  initial?: CatalogFormValue;
  save: (value: CatalogFormValue) => Observable<unknown>;
  delete?: () => Observable<unknown>;
  /** מה יקרה במחיקה, למשל "3 משרות יתנתקו ממנה". */
  deleteWarning?: string;
  /** הפריט הקיים עם השם שהוקלד, אם יש (בלי הפריט שנערך). מוצג מתחת לשדה השם. */
  duplicateOf?: (name: string) => CatalogDuplicate | null;
}

export type CatalogFormDialogResult = 'saved' | 'deleted';

type BusyState = 'idle' | 'saving' | 'deleting';

/** ריק, או כתובת מלאה של http או https. */
const webUrl: ValidatorFn = (control) => {
  const value = String(control.value ?? '').trim();
  return value === '' || /^https?:\/\/\S+$/i.test(value) ? null : { url: true };
};

const notBlank: ValidatorFn = (control) =>
  String(control.value ?? '').trim() === '' ? { required: true } : null;

/**
 * חלון הוספה ועריכה לרשימה מנוהלת (חברה, חברת השמה, פלטפורמה).
 * השדות מוגדרים ברשימה, כך שאותו חלון משמש לכל הרשימות.
 * ערך טקסט ריק, ושדה שמוסתר לפי שאר הערכים, נשלחים לשרת כ־null.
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
    ReactiveFormsModule,
    RouterLink,
  ],
  selector: 'app-catalog-form-dialog',
  styleUrl: './catalog-form-dialog.scss',
  templateUrl: './catalog-form-dialog.html',
})
export class CatalogFormDialog {
  protected readonly data = inject<CatalogFormDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<CatalogFormDialog, CatalogFormDialogResult>>(MatDialogRef);

  protected readonly form = new FormGroup(
    Object.fromEntries(
      this.data.fields.map((field) => [field.key, this.createControl(field)]),
    ) as Record<string, FormControl<string | boolean>>,
  );

  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  /** השדות שמוצגים עכשיו, לפי התנאי של כל שדה. */
  protected readonly visibleFields = computed(() => {
    const value = this.value() as CatalogFormValue;
    return this.data.fields.filter((field) => field.visibleWhen?.(value) ?? true);
  });

  protected readonly duplicate = computed(() => {
    const name = this.value()['name'];
    return typeof name === 'string' ? (this.data.duplicateOf?.(name) ?? null) : null;
  });

  protected readonly busy = signal<BusyState>('idle');
  protected readonly confirmingDelete = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly deleteLabel = computed(() => {
    if (this.busy() === 'deleting') {
      return 'מוחק...';
    }
    if (!this.confirmingDelete()) {
      return 'מחיקה';
    }
    const warning = this.data.deleteWarning;
    return warning ? `בטוח? ${warning}. לחץ שוב למחיקה` : 'בטוח? לחץ שוב למחיקה';
  });

  protected control(key: string): FormControl<string | boolean> {
    return this.form.controls[key];
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const visible = new Set(this.visibleFields());
    const value: CatalogFormValue = {};
    for (const field of this.data.fields) {
      const raw = this.form.controls[field.key].value;
      if (!visible.has(field)) {
        value[field.key] = null;
      } else {
        value[field.key] = typeof raw === 'boolean' ? raw : raw.trim() === '' ? null : raw.trim();
      }
    }

    this.start('saving');
    this.data.save(value).subscribe({
      next: () => this.dialogRef.close('saved'),
      error: (error: unknown) => this.fail(serverMessage(error) ?? 'השמירה נכשלה. אפשר לנסות שוב.'),
    });
  }

  /** לחיצה ראשונה מבקשת אישור, לחיצה שנייה מוחקת. */
  protected delete(): void {
    const remove = this.data.delete;
    if (!remove) {
      return;
    }
    if (!this.confirmingDelete()) {
      this.confirmingDelete.set(true);
      return;
    }

    this.start('deleting');
    remove().subscribe({
      next: () => this.dialogRef.close('deleted'),
      error: () => this.fail('המחיקה נכשלה. אפשר לנסות שוב.'),
    });
  }

  private createControl(field: CatalogField): FormControl<string | boolean> {
    const source = this.data.existing ?? this.data.initial ?? {};
    const value = source[field.key];

    if (field.type === 'toggle') {
      return new FormControl<string | boolean>(
        value === null || value === undefined ? true : value,
        {
          nonNullable: true,
        },
      );
    }

    const validators: ValidatorFn[] = [];
    if (field.required) validators.push(notBlank);
    if (field.type === 'url') validators.push(webUrl);
    if (field.type === 'email') validators.push(Validators.email);

    return new FormControl<string | boolean>(typeof value === 'string' ? value : '', {
      nonNullable: true,
      validators,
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

/** ההודעה הראשונה מתשובת בדיקה של השרת (400), למשל "כבר יש חברה בשם הזה". */
export function serverMessage(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse) || error.status !== 400) {
    return null;
  }
  const errors = (error.error as { errors?: Record<string, string[]> } | null)?.errors;
  const first = errors ? Object.values(errors)[0]?.[0] : undefined;
  return first ?? null;
}
