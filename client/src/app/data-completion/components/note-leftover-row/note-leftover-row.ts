import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';

import { jobSubtitle, jobTitle } from '../../../applications/logic/job-labels';
import { JOB_ROLE_LABELS, JOB_ROLES, JobRole } from '../../../applications/models/job-application';
import { serverMessage } from '../../../catalogs/components/catalog-form-dialog/catalog-form-dialog';
import { normalizeName } from '../../../catalogs/logic/catalog-names';
import { PlatformsStore } from '../../../catalogs/state/catalog-store';
import { PersonPicker } from '../../../people/components/person-picker/person-picker';
import { PeopleStore } from '../../../people/state/people-store';
import { LEFTOVER_KIND_LABELS } from '../../logic/note-leftovers';
import { JobFixRequest, NoteLeftover } from '../../models/data-completion';
import { DataCompletionStore } from '../../state/data-completion-store';

/**
 * שורה שנשארה בהערות של משרה מההסבות. אפשר להפוך אותה לשדה אמיתי, או רק להסיר אותה מההערות.
 * "מקור" הופך לפלטפורמה של המשרה, ו"איש קשר" לאדם במשרה עם התפקיד שלו בה.
 * בשני המקרים השורה נמחקת מההערות באותה שמירה.
 */
@Component({
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    PersonPicker,
    ReactiveFormsModule,
    RouterLink,
  ],
  selector: 'app-note-leftover-row',
  styleUrls: ['../completion-row.scss', './note-leftover-row.scss'],
  templateUrl: './note-leftover-row.html',
})
export class NoteLeftoverRow implements OnInit {
  readonly item = input.required<NoteLeftover>();

  private readonly store = inject(DataCompletionStore);
  private readonly people = inject(PeopleStore);
  protected readonly platforms = inject(PlatformsStore);

  protected readonly kindLabels = LEFTOVER_KIND_LABELS;
  protected readonly roles = JOB_ROLES;
  protected readonly roleLabels = JOB_ROLE_LABELS;

  protected readonly title = computed(() => jobTitle(this.item().job));
  protected readonly subtitle = computed(() => jobSubtitle(this.item().job));

  /** האנשים שכבר במשרה לא מוצעים שוב. */
  protected readonly jobPeople = computed(() =>
    this.item().job.people.map((person) => person.personId),
  );

  protected readonly platform = new FormControl<string | null>(null);
  protected readonly person = new FormControl('', { nonNullable: true });
  protected readonly role = new FormControl<JobRole>('recruiter', { nonNullable: true });

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  /** בחירה מוצעת: פלטפורמה או אדם עם בדיוק אותו שם כמו בשורה. */
  ngOnInit(): void {
    const value = normalizeName(this.item().value);
    if (this.item().kind === 'source') {
      this.platform.setValue(this.platforms.byName().get(value)?.id ?? null);
    } else {
      const matches = this.people.people().filter((p) => normalizeName(p.name) === value);
      if (matches.length === 1 && !this.jobPeople().includes(matches[0].id)) {
        this.person.setValue(matches[0].id);
      }
    }
  }

  /** הופך את השורה לשדה: פלטפורמה, או אדם במשרה. */
  protected convert(): void {
    if (this.item().kind === 'source') {
      if (!this.platform.value) {
        this.error.set('בחר פלטפורמה');
        return;
      }
      this.save({ platformId: this.platform.value });
    } else {
      if (!this.person.value) {
        this.person.markAsTouched();
        this.error.set('בחר איש קשר מהרשימה, או הוסף איש קשר חדש');
        return;
      }
      this.save({ person: { personId: this.person.value, role: this.role.value } });
    }
  }

  /** רק מסיר את השורה מההערות, בלי לשנות שום שדה. */
  protected dismiss(): void {
    this.save({});
  }

  private save(fix: JobFixRequest): void {
    this.saving.set(true);
    this.error.set(null);
    this.store
      .fixJob(this.item().job.id, { ...fix, resolvedNoteLine: this.item().line })
      .subscribe({
        next: () => this.saving.set(false),
        error: (error: unknown) => {
          this.saving.set(false);
          this.error.set(serverMessage(error) ?? 'השמירה נכשלה. אפשר לנסות שוב.');
        },
      });
  }
}
