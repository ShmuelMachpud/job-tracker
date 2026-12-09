import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { serverMessage } from '../../../catalogs/components/catalog-form-dialog/catalog-form-dialog';
import {
  ACTIVITY_TYPE_LABELS,
  ACTIVITY_TYPES,
  ActivityType,
} from '../../../activities/models/activity';
import {
  GOAL_PERIOD_LABELS,
  GOAL_PERIODS,
  GoalPeriod,
  GoalRequest,
  MAX_GOAL_TARGET,
} from '../../models/goal';
import { GoalsStore } from '../../state/goals-store';

/** יעד חדש שנוסף בחלון מתחיל כך. */
const NEW_GOAL: GoalRequest = { activityType: 'sentCv', target: 5, period: 'weekly' };

/**
 * עריכת כל היעדים בחלון אחד: הוספה, שינוי ומחיקה של שורות.
 * השמירה שולחת את כל הרשימה, והיא מחליפה את היעדים בשרת.
 */
@Component({
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  selector: 'app-goals-form-dialog',
  styleUrl: './goals-form-dialog.scss',
  templateUrl: './goals-form-dialog.html',
})
export class GoalsFormDialog {
  private readonly store = inject(GoalsStore);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<GoalsFormDialog>);

  protected readonly activityTypes = ACTIVITY_TYPES;
  protected readonly activityTypeLabels = ACTIVITY_TYPE_LABELS;
  protected readonly periods = GOAL_PERIODS;
  protected readonly periodLabels = GOAL_PERIOD_LABELS;
  protected readonly maxTarget = MAX_GOAL_TARGET;

  protected readonly goals = this.fb.array(this.store.goals().map((goal) => this.row(goal)));
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected add(): void {
    this.goals.push(this.row(NEW_GOAL));
  }

  protected remove(index: number): void {
    this.goals.removeAt(index);
  }

  protected save(): void {
    if (this.goals.invalid) {
      this.goals.markAllAsTouched();
      return;
    }

    const requests: GoalRequest[] = this.goals
      .getRawValue()
      .map((value) => ({ ...value, target: Number(value.target) }));

    this.saving.set(true);
    this.error.set(null);
    this.store.replaceAll(requests).subscribe({
      next: () => this.dialogRef.close(),
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(serverMessage(error) ?? 'השמירה נכשלה. אפשר לנסות שוב.');
      },
    });
  }

  private row(goal: GoalRequest) {
    return this.fb.group({
      activityType: this.fb.control<ActivityType>(goal.activityType, Validators.required),
      target: this.fb.control<number>(goal.target, [
        Validators.required,
        Validators.min(1),
        Validators.max(MAX_GOAL_TARGET),
      ]),
      period: this.fb.control<GoalPeriod>(goal.period, Validators.required),
    });
  }
}
