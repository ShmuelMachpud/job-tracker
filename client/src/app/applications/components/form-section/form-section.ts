import { Component, input, model } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

let nextId = 0;

/**
 * חלק בטופס שנפתח ונסגר בלחיצה על הכותרת.
 * השדות נשארים בטופס גם כשהחלק סגור (רק מוסתרים), כך שהערכים שלהם לא הולכים לאיבוד.
 */
@Component({
  imports: [MatIconModule],
  selector: 'app-form-section',
  styleUrl: './form-section.scss',
  templateUrl: './form-section.html',
})
export class FormSection {
  readonly title = input.required<string>();
  /** שורה קצרה ליד הכותרת כשהחלק סגור, למשל כמה שדות מולאו. */
  readonly summary = input<string | null>(null);
  readonly expanded = model(false);

  protected readonly contentId = `form-section-${nextId++}`;

  protected toggle(): void {
    this.expanded.update((expanded) => !expanded);
  }
}
