import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormGroupDirective,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';

import { todayIsoDate } from '../../../applications/logic/iso-date';
import { companyLabel } from '../../../applications/logic/job-labels';
import { JobApplication } from '../../../applications/models/job-application';
import { Organization } from '../../../catalogs/models/catalog';
import { Person } from '../../../people/models/person';
import { PeopleStore } from '../../../people/state/people-store';
import {
  Activity,
  ACTIVITY_CHANNEL_LABELS,
  ACTIVITY_CHANNELS,
  ACTIVITY_TYPE_LABELS,
  ACTIVITY_TYPES,
  ActivityChannel,
  ActivityRequest,
  ActivityResponse,
  ActivityType,
} from '../../models/activity';
import { ActivitiesStore } from '../../state/activities-store';

const notBlank: ValidatorFn = (control) =>
  String(control.value ?? '').trim() === '' ? { required: true } : null;

/** בפעולה מסוג "אחר" אין דרך לדעת מה קרה בלי תקציר. */
const summaryRequiredForOther: ValidatorFn = (group) => {
  const { type, summary } = group.getRawValue() as { type: ActivityType; summary: string };
  return type === 'other' && summary.trim() === '' ? { summaryRequired: true } : null;
};

/**
 * טופס קצר לפעולה ביומן, בתוך הדף ולא בחלון.
 * בדף של אדם, האדם קבוע. בדף של משרה, בוחרים מול מי מבין האנשים במשרה (או אף אחד).
 * כשיש אדם, אפשר לעדכן באותה שמירה גם את הפעולה הבאה שלו.
 */
@Component({
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  selector: 'app-activity-form',
  styleUrl: './activity-form.scss',
  templateUrl: './activity-form.html',
})
export class ActivityForm implements OnInit {
  /** בדף של אדם, כל פעולה היא מולו, ולכן אין בחירה. */
  readonly person = input<Person | null>(null);
  /** האנשים לבחירה, כשאין אדם קבוע. הראשון נבחר מראש. */
  readonly people = input<Person[]>([]);
  /** המשרות לבחירת המשרה שהפעולה עוסקת בה. */
  readonly jobs = input<JobApplication[]>([]);
  /** בדף של משרה אחת, כל פעולה עוסקת במשרה הזו, ולכן אין בחירה. */
  readonly fixedJob = input<JobApplication | null>(null);
  /** הארגונים לבחירה. בלי רשימה, אין בחירה, ובעריכה הארגון נשמר כמו שהיה. */
  readonly organizations = input<Organization[]>([]);
  /** פעולה לעריכה. בלי פעולה, הטופס מוסיף פעולה חדשה. */
  readonly existing = input<Activity | null>(null);

  readonly saved = output<ActivityResponse>();
  readonly cancelled = output<void>();

  private readonly store = inject(ActivitiesStore);
  private readonly peopleStore = inject(PeopleStore);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly types = ACTIVITY_TYPES;
  protected readonly typeLabels = ACTIVITY_TYPE_LABELS;
  protected readonly channels = ACTIVITY_CHANNELS;
  protected readonly channelLabels = ACTIVITY_CHANNEL_LABELS;

  protected readonly form = this.fb.group(
    {
      type: ['sentMessage' as ActivityType],
      date: [todayIsoDate(), notBlank],
      channel: ['' as ActivityChannel | ''],
      personId: [''],
      applicationId: [''],
      organizationId: [''],
      summary: [''],
      updateNextAction: [false],
      nextAction: [''],
      nextActionAt: [''],
    },
    { validators: summaryRequiredForOther },
  );

  /** כדי לאפס גם את מצב "נשלח" של הטופס, ולא רק את הערכים. */
  private readonly formDirective = viewChild.required(FormGroupDirective);

  private readonly personId = toSignal(this.form.controls.personId.valueChanges, {
    initialValue: '',
  });

  /** האנשים לבחירה. בעריכה, גם האדם של הפעולה, אם הוא כבר לא במשרה. */
  protected readonly personChoices = computed(() => {
    const choices = this.people();
    const current = this.existing()?.personId;
    const missing = current && !choices.some((person) => person.id === current);
    const person = missing ? this.peopleStore.byId().get(current) : undefined;
    return person ? [...choices, person] : choices;
  });

  /** האדם שהפעולה מולו: הקבוע, או זה שנבחר. */
  protected readonly selectedPerson = computed(
    () => this.person() ?? this.peopleStore.byId().get(this.personId()) ?? null,
  );

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const existing = this.existing();
    if (existing) {
      this.form.patchValue({
        type: existing.type,
        date: existing.date,
        channel: existing.channel ?? '',
        personId: existing.personId ?? '',
        applicationId: existing.applicationId ?? '',
        organizationId: existing.organizationId ?? '',
        summary: existing.summary ?? '',
      });
    } else {
      this.form.patchValue({ personId: this.people()[0]?.id ?? '' });
    }
    this.fillNextAction();
  }

  protected jobLabel(job: JobApplication): string {
    return `${companyLabel(job)} · ${job.role}`;
  }

  /** הפעולה הבאה מתחילה ממה שכבר רשום אצל האדם, כדי שיהיה קל לעדכן אותה. */
  protected fillNextAction(): void {
    const person = this.selectedPerson();
    this.form.patchValue({
      nextAction: person?.nextAction ?? '',
      nextActionAt: person?.nextActionAt ?? '',
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const existing = this.existing();
    const personId = this.person()?.id ?? (value.personId || null);
    const request: ActivityRequest = {
      type: value.type,
      date: value.date,
      channel: value.channel || null,
      summary: value.summary.trim() || null,
      personId,
      applicationId: this.fixedJob()?.id ?? (value.applicationId || null),
      organizationId:
        this.organizations().length > 0
          ? value.organizationId || null
          : (existing?.organizationId ?? null),
      nextAction:
        personId && value.updateNextAction
          ? { action: value.nextAction.trim() || null, at: value.nextActionAt || null }
          : null,
    };

    const save$: Observable<ActivityResponse> = existing
      ? this.store.update(existing.id, request)
      : this.store.create(request);

    this.busy.set(true);
    this.error.set(null);
    save$.subscribe({
      next: (response) => {
        this.busy.set(false);
        this.reset();
        this.saved.emit(response);
      },
      error: () => {
        this.busy.set(false);
        this.error.set('השמירה נכשלה. אפשר לנסות שוב.');
      },
    });
  }

  /** אחרי הוספה הטופס מתרוקן לפעולה הבאה, ומשאיר את הסוג, הערוץ והאדם. */
  private reset(): void {
    if (this.existing()) {
      return;
    }
    // בלי resetForm, השדות הריקים היו מוצגים מיד כשגיאה (הטופס עדיין במצב "נשלח")
    const { type, channel, personId } = this.form.getRawValue();
    this.formDirective().resetForm({
      type,
      date: todayIsoDate(),
      channel,
      personId,
      applicationId: '',
      organizationId: '',
      summary: '',
      updateNextAction: false,
      nextAction: '',
      nextActionAt: '',
    });
    this.fillNextAction();
  }
}
