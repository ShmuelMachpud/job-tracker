import { Component, computed, effect, inject, Signal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';

import {
  addOtherPerson,
  createApplicationForm,
  fillForm,
  initialStatus,
  mainRoleFor,
  missingFields,
  publisherError,
  toDetailsRequest,
} from '../../forms/application-form';
import {
  filledCount,
  FORM_SECTION_LABELS,
  FORM_SECTIONS,
  FormSection as FormSectionName,
  sectionsWithErrors,
  sectionsWithRequired,
} from '../../forms/application-form-sections';
import { isBeforeApplying } from '../../logic/status-groups';
import {
  APPLIED_TO_LABELS,
  APPLY_METHOD_LABELS,
  applyMethodsFor,
  isMessageMethod,
  POSTING_KIND_HINTS,
  POSTING_KIND_LABELS,
  POSTING_KINDS,
  PostingKind,
  WORK_MODE_LABELS,
  WORK_MODES,
} from '../../models/posting';
import { serverMessage } from '../../../catalogs/components/catalog-form-dialog/catalog-form-dialog';
import { NameField } from '../../../catalogs/components/name-field/name-field';
import { OrganizationsStore, PlatformsStore } from '../../../catalogs/state/catalog-store';
import { PLATFORM_TEMPLATE_LABELS } from '../../../catalogs/models/catalog';
import { APPLICATION_STATUSES, ApplicationStatus } from '../../models/application-status';
import {
  JOB_PUBLISHER_LABELS,
  JOB_PUBLISHERS,
  JOB_ROLE_LABELS,
  JOB_ROLES,
  JobApplication,
} from '../../models/job-application';
import { ApplicationsStore } from '../../state/applications-store';
import { ActivitiesStore } from '../../../activities/state/activities-store';
import { FormSection } from '../form-section/form-section';
import { JobLinkField } from '../job-link-field/job-link-field';
import { StatusBadge } from '../status-badge/status-badge';
import { PersonPicker } from '../../../people/components/person-picker/person-picker';

/** מה פותחים: null למשרה חדשה, או משרה קיימת לעריכה. */
export interface ApplicationFormDialogData {
  application: JobApplication | null;
}

/** מה קרה בחלון. כשהחלון נסגר בלי פעולה, התוצאה היא undefined. */
export type ApplicationFormDialogResult =
  | { kind: 'created'; application: JobApplication }
  | { kind: 'updated'; application: JobApplication }
  | { kind: 'deleted'; application: JobApplication };

type BusyState = 'idle' | 'saving' | 'deleting';

/**
 * הוספה ועריכה של משרה. השדות מחולקים לחלקים: הבסיס תמיד פתוח, ושאר החלקים
 * (אנשים וארגונים, הגשה, פרטי המשרה, המשך) מקופלים ונפתחים בלחיצה.
 * חלק שיש בו שדה חובה לפי הסוג נפתח לבד, וכך גם חלק עם שגיאה אחרי ניסיון שמירה.
 */
@Component({
  imports: [
    FormSection,
    JobLinkField,
    MatButtonModule,
    MatButtonToggleModule,
    MatDialogModule,
    MatIconModule,
    NameField,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    PersonPicker,
    StatusBadge,
  ],
  selector: 'app-application-form-dialog',
  styleUrl: './application-form-dialog.scss',
  templateUrl: './application-form-dialog.html',
})
export class ApplicationFormDialog {
  private readonly store = inject(ApplicationsStore);
  private readonly activities = inject(ActivitiesStore);
  protected readonly organizations = inject(OrganizationsStore);
  protected readonly platforms = inject(PlatformsStore);
  protected readonly templateLabels = PLATFORM_TEMPLATE_LABELS;
  protected readonly kinds = POSTING_KINDS;
  protected readonly kindLabels = POSTING_KIND_LABELS;
  protected readonly roles = JOB_ROLES;
  protected readonly roleLabels = JOB_ROLE_LABELS;
  protected readonly publishers = JOB_PUBLISHERS;
  protected readonly publisherLabels = JOB_PUBLISHER_LABELS;
  protected readonly kindHints = POSTING_KIND_HINTS;
  protected readonly applyMethodLabels = APPLY_METHOD_LABELS;
  protected readonly workModes = WORK_MODES;
  protected readonly workModeLabels = WORK_MODE_LABELS;
  private readonly dialogRef =
    inject<MatDialogRef<ApplicationFormDialog, ApplicationFormDialogResult>>(MatDialogRef);

  /** המשרה שנערכת, או null כשמוסיפים משרה חדשה. */
  protected readonly existing = inject<ApplicationFormDialogData>(MAT_DIALOG_DATA).application;

  protected readonly form = createApplicationForm(inject(NonNullableFormBuilder));

  /**
   * הסטטוס לא חלק מהטופס, כי הוא לא נשמר עם הפרטים.
   * במשרה חדשה בוחרים בו את סטטוס ההתחלה. בעריכה הוא נעול: משנים אותו מהטבלה, כדי שיירשם בהיסטוריה.
   */
  protected readonly statusControl = new FormControl<ApplicationStatus>(
    { value: this.existing?.status ?? 'applied', disabled: this.existing !== null },
    { nonNullable: true },
  );
  protected readonly statuses = APPLICATION_STATUSES;

  private readonly status: Signal<ApplicationStatus> = toSignal(this.statusControl.valueChanges, {
    initialValue: this.statusControl.value,
  });

  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  /** מודעה, פוסט או פנייה. ריק בפלטפורמה שאין לה סוגים. */
  protected readonly kind = computed(() => (this.value().postingKind ?? '') as PostingKind | '');

  /** לפלטפורמה בתבנית לינקדאין יש סוגים, ולכל סוג טופס משלו. */
  protected readonly hasKinds = computed(
    () => this.platforms.byId().get(this.value().platformId ?? '')?.template === 'linkedIn',
  );

  protected readonly applyMethods = computed(() => applyMethodsFor(this.kind() || null));
  protected readonly applyMethod = computed(() => this.value().applyMethod ?? '');
  protected readonly showApplyUrl = computed(() => this.applyMethod() === 'externalSite');
  protected readonly showAppliedTo = computed(() => isMessageMethod(this.applyMethod() || null));
  protected readonly appliedToLabel = computed(
    () => APPLIED_TO_LABELS[this.applyMethod() || 'other'] ?? 'לאן שלחתי',
  );

  /** בפנייה חדשה עוד לא הגשתי: דרך ההגשה ממולאת בהמשך, בעריכה. */
  protected readonly showApplyMethod = computed(
    () => !(this.kind() === 'outreach' && this.existing === null),
  );
  protected readonly isNewOutreach = computed(
    () => this.kind() === 'outreach' && this.existing === null,
  );

  protected readonly urlLabel = computed(() => {
    switch (this.kind()) {
      case 'listing':
        return 'קישור למודעה בלינקדאין';
      case 'post':
        return 'קישור לפוסט';
      case 'outreach':
        return 'קישור למשרה (אם המגייסת שלחה)';
      default:
        return 'קישור למשרה';
    }
  });

  /** השדה של האדם הראשי: מי זה, לפי הסוג. */
  protected readonly contactLabel = computed(() => {
    switch (this.kind()) {
      case 'listing':
        return 'מגייסת מהמודעה (אם יש)';
      case 'post':
        return 'מפרסם הפוסט';
      case 'outreach':
        return 'המגייסת שפנתה';
      default:
        return 'דרך מי';
    }
  });

  /** ההודעה בשדה "מי פרסם", כשהוא לא מתאים לשאר הטופס. */
  protected readonly publisherMessage = computed(() => {
    this.value();
    return publisherError(this.form.getRawValue());
  });

  /** משרה שעוד לא הוגשה: התאריך הוא תאריך השמירה או הפנייה, לא תאריך ההגשה. */
  protected readonly dateLabel = computed(() => {
    if (this.kind() === 'outreach' && this.status() === 'recruiterOutreach') {
      return 'תאריך הפנייה';
    }
    return isBeforeApplying(this.status()) ? 'תאריך שמירה' : 'תאריך הגשה';
  });
  protected readonly timeLabel = computed(() => {
    if (this.kind() === 'outreach' && this.status() === 'recruiterOutreach') {
      return 'שעת הפנייה';
    }
    return isBeforeApplying(this.status()) ? 'שעת שמירה' : 'שעת הגשה';
  });

  protected readonly sectionLabels = FORM_SECTION_LABELS;

  /** החלקים הפתוחים. בהתחלה כולם סגורים (חוץ מאלה שיש בהם שדה חובה). */
  private readonly openSections = signal<ReadonlySet<FormSectionName>>(new Set());

  /** בכותרת של כל חלק: כמה שדות מולאו בו, כדי שחלק סגור לא ייראה ריק. */
  protected readonly sectionSummaries = computed(() => {
    this.value();
    const value = this.form.getRawValue();
    return Object.fromEntries(
      FORM_SECTIONS.map((section) => {
        const count = filledCount(value, section);
        return [section, count > 0 ? `מולאו ${count}` : null];
      }),
    ) as Record<FormSectionName, string | null>;
  });

  protected readonly busy = signal<BusyState>('idle');
  protected readonly confirmingDelete = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly deleteLabel = computed(() => {
    if (this.busy() === 'deleting') {
      return 'מוחק...';
    }
    return this.confirmingDelete() ? 'בטוח? לחץ שוב למחיקה' : 'מחיקה';
  });

  /** הפלטפורמות בבחירה: הפעילות, וזו שכבר נבחרה במשרה (גם אם הפסיקה להיות פעילה). */
  protected readonly platformChoices = computed(() =>
    this.platforms.choicesFor(this.existing?.platformId ?? null),
  );

  /** האנשים שכבר נבחרו, כדי שלא יוצעו שוב בשדה אחר. */
  protected readonly chosenPeople = computed(() => {
    const value = this.value();
    return [
      value.mainPersonId ?? '',
      ...(value.otherPeople ?? []).map((person) => person?.personId ?? ''),
    ].filter((id) => id !== '');
  });

  constructor() {
    this.organizations.ensureLoaded();
    this.platforms.ensureLoaded();
    if (this.existing) {
      fillForm(this.form, this.existing, this.organizations.nameOf(this.existing.agencyId));
    }
    this.followPlatformAndKind();
    this.followPublisher();
    this.openRequiredSections();
  }

  protected isOpen(section: FormSectionName): boolean {
    return this.openSections().has(section);
  }

  protected setOpen(section: FormSectionName, open: boolean): void {
    this.openSections.update((current) => {
      const next = new Set(current);
      if (open) {
        next.add(section);
      } else {
        next.delete(section);
      }
      return next;
    });
  }

  /** פותח חלקים (בלי לסגור אחרים). */
  private open(sections: readonly FormSectionName[]): void {
    for (const section of sections) {
      this.setOpen(section, true);
    }
  }

  /**
   * כשהסוג או הסטטוס הופכים שדה בחלק מקופל לחובה, החלק נפתח לבד.
   * אפשר לסגור אותו שוב; הוא ייפתח מחדש רק כשהחובה משתנה.
   */
  private openRequiredSections(): void {
    const required = computed(
      () => {
        this.value();
        return sectionsWithRequired(this.form.getRawValue(), this.status(), this.existing === null);
      },
      { equal: (a, b) => a.join() === b.join() },
    );
    effect(() => {
      const sections = required();
      untracked(() => this.open(sections));
    });
  }

  /**
   * פלטפורמה בתבנית לינקדאין מתחילה כמודעה, ופלטפורמה אחרת מוחקת את הסוג.
   * במשרה חדשה הסוג קובע גם את סטטוס ההתחלה (פנייה מתחילה ב"פנייה ממגייסת").
   * דרך הגשה שלא מתאימה לסוג החדש מתנקה.
   */
  private followPlatformAndKind(): void {
    const { platformId, postingKind, applyMethod, mainPersonRole } = this.form.controls;

    platformId.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => {
      const isLinkedIn = this.platforms.byId().get(id)?.template === 'linkedIn';
      if (!isLinkedIn) {
        postingKind.setValue('');
      } else if (postingKind.value === '') {
        postingKind.setValue('listing');
      }
    });

    postingKind.valueChanges.pipe(takeUntilDestroyed()).subscribe((kind) => {
      if (this.existing === null) {
        this.statusControl.setValue(initialStatus(kind));
      }
      mainPersonRole.setValue(mainRoleFor(kind));
      const method = applyMethod.value;
      if (method !== '' && !applyMethodsFor(kind || null).includes(method)) {
        applyMethod.setValue('');
      }
      this.clearRequiredErrors();
    });
  }

  /**
   * "מי פרסם: אדם" והתפקיד "מפרסם" של האדם הראשי הולכים יחד:
   * בחירה באחד מעדכנת את השני, וביטול של אחד מבטל את השני.
   */
  private followPublisher(): void {
    const { publisher, mainPersonRole } = this.form.controls;

    mainPersonRole.valueChanges.pipe(takeUntilDestroyed()).subscribe((role) => {
      if (role === 'publisher') {
        publisher.setValue('person');
      } else if (publisher.value === 'person' && !this.hasOtherPublisher()) {
        publisher.setValue('');
      }
    });

    publisher.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      if (value === 'person' && !this.hasOtherPublisher()) {
        mainPersonRole.setValue('publisher');
      } else if (value !== 'person' && mainPersonRole.value === 'publisher') {
        mainPersonRole.setValue('recruiter');
      }
    });
  }

  /** האם אחד מהאנשים הנוספים (לא הראשי) בתפקיד "מפרסם". */
  private hasOtherPublisher(): boolean {
    return this.form.controls.otherPeople
      .getRawValue()
      .some((person) => person.personId !== '' && person.role === 'publisher');
  }

  /**
   * שגיאות "חובה" נקבעות בשמירה לפי הסוג. כשהסוג משתנה הן כבר לא נכונות:
   * בדיקה מחדש של כל שדה מוחקת אותן ומשאירה רק את הבדיקות הקבועות (למשל קישור תקין).
   */
  private clearRequiredErrors(): void {
    for (const control of Object.values(this.form.controls)) {
      control.updateValueAndValidity({ emitEvent: false });
    }
    this.error.set(null);
  }

  protected addPerson(): void {
    addOtherPerson(this.form);
  }

  protected removePerson(index: number): void {
    this.form.controls.otherPeople.removeAt(index);
  }

  protected save(): void {
    const value = this.form.getRawValue();
    const missing = missingFields(value, this.statusControl.value, this.existing === null);
    for (const field of missing) {
      const control = this.form.get(field);
      control?.setErrors({ ...control.errors, required: true });
    }
    if (this.form.invalid || missing.length > 0) {
      this.form.markAllAsTouched();
      this.open(sectionsWithErrors(this.form));
      this.error.set(missing.length > 0 ? 'חסרים שדות חובה, הם מסומנים באדום.' : null);
      return;
    }

    const details = toDetailsRequest(value);
    const existing = this.existing;
    const save$: Observable<JobApplication> = existing
      ? this.store.update(existing.id, details)
      : this.store.create({
          details,
          status: this.statusControl.value,
          outreachSummary: this.isNewOutreach() ? value.outreachSummary.trim() : null,
        });
    const kind = existing ? 'updated' : 'created';

    this.start('saving');
    save$.subscribe({
      next: (application) => {
        // משרה חדשה כ"הוגש" או פנייה של מגייסת נרשמות בשרת גם כפעולה ביומן
        if (!existing) {
          this.activities.refresh();
        }
        this.dialogRef.close({ kind, application });
      },
      error: (error: unknown) =>
        this.fail(
          serverMessage(error) ?? 'השמירה נכשלה. הפרטים שמילאת נשמרו בחלון, אפשר לנסות שוב.',
        ),
    });
  }

  /** לחיצה ראשונה מבקשת אישור, לחיצה שנייה מוחקת. */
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
      next: () => this.dialogRef.close({ kind: 'deleted', application: existing }),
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
