import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { todayIsoDate } from '../../../applications/logic/iso-date';
import { ACTIVITY_TYPE_LABELS, Activity } from '../../../activities/models/activity';
import { goalProgress, GoalProgress } from '../../logic/goal-progress';
import { CURRENT_PERIOD_LABELS } from '../../models/goal';
import { GoalsStore } from '../../state/goals-store';
import { GoalsFormDialog } from '../goals-form-dialog/goals-form-dialog';

/** כרטיס היעדים במסך הראשי: ההתקדמות בכל יעד, וכפתור "עריכה" שפותח את חלון היעדים. */
@Component({
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule],
  selector: 'app-goals-card',
  styleUrl: './goals-card.scss',
  templateUrl: './goals-card.html',
})
export class GoalsCard {
  /** יומן הפעולות, שממנו נספרת ההתקדמות. */
  readonly activities = input.required<readonly Activity[]>();

  protected readonly store = inject(GoalsStore);
  private readonly dialog = inject(MatDialog);

  protected readonly progress = computed(() =>
    goalProgress(this.store.goals(), this.activities(), todayIsoDate()),
  );

  protected label(item: GoalProgress): string {
    return ACTIVITY_TYPE_LABELS[item.goal.activityType];
  }

  protected describe(item: GoalProgress): string {
    return `${item.done} מתוך ${item.goal.target} ${CURRENT_PERIOD_LABELS[item.goal.period]}`;
  }

  /** אחוז למילוי הפס. מעבר ליעד הפס נשאר מלא. */
  protected percent(item: GoalProgress): number {
    return Math.min(100, (item.done / item.goal.target) * 100);
  }

  protected edit(): void {
    this.dialog.open(GoalsFormDialog, { width: '560px', maxWidth: '95vw' });
  }
}
