import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { JobExtractionApi } from '../../data/job-extraction-api';
import { ApplicationForm, applySuggestion } from '../../forms/application-form';
import { normalizeName } from '../../../catalogs/logic/catalog-names';
import { PlatformsStore } from '../../../catalogs/state/catalog-store';

type ImportState = 'idle' | 'loading' | 'done' | 'error';

/**
 * שדה הקישור של המשרה, עם ייבוא מקישור: מבקש מהשרת הצעה וממלא בה את השדות הריקים בטופס.
 * הייבוא רץ בלחיצה על "מלא פרטים", ב־Enter, ולבד כשמדביקים קישור לשדה.
 * עובד גם בעריכה: שדה שכבר מולא לא נדרס.
 */
@Component({
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  selector: 'app-job-link-field',
  styleUrl: './job-link-field.scss',
  templateUrl: './job-link-field.html',
})
export class JobLinkField {
  readonly form = input.required<ApplicationForm>();
  readonly label = input.required<string>();
  /** בפוסט ובפנייה אין דף משרה לקרוא, ולכן אין ייבוא. */
  readonly importable = input(true);

  private readonly api = inject(JobExtractionApi);
  private readonly platforms = inject(PlatformsStore);

  protected readonly state = signal<ImportState>('idle');
  protected readonly message = signal<string | null>(null);

  /** הדבקה של קישור מפעילה את הייבוא מיד, עם הטקסט שהודבק (השדה עוד לא התעדכן בו). */
  protected onPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text').trim() ?? '';
    if (this.importable() && /^https?:\/\//i.test(pasted)) {
      this.extract(pasted);
    }
  }

  protected extract(url = this.form().controls.url.value.trim()): void {
    if (url === '') {
      this.finish('error', 'הדבק קודם קישור למשרה');
      return;
    }

    this.state.set('loading');
    this.message.set(null);

    this.api.extract(url).subscribe({
      next: (suggestion) => {
        const filled = applySuggestion(
          this.form(),
          suggestion,
          (name) => this.platforms.byName().get(normalizeName(name))?.id ?? null,
        );
        const details = filled.filter((label) => label !== 'קישור');

        if (details.length === 0) {
          this.finish('error', 'לא מצאנו פרטים חדשים בדף. את השאר אפשר למלא ידנית.');
        } else {
          this.finish('done', `מילאנו: ${details.join(', ')}. כדאי לעבור על הפרטים לפני השמירה.`);
        }
      },
      error: (error: HttpErrorResponse) => this.finish('error', errorMessage(error)),
    });
  }

  private finish(state: ImportState, message: string): void {
    this.state.set(state);
    this.message.set(message);
  }
}

/** השרת מחזיר את סיבת הכישלון בשדה errors.url. אם אין, מציגים הודעה כללית. */
function errorMessage(error: HttpErrorResponse): string {
  const fromServer: unknown = error.error?.errors?.url?.[0];
  return typeof fromServer === 'string'
    ? fromServer
    : 'לא הצלחנו לקרוא את הקישור. אפשר למלא את הפרטים ידנית.';
}
