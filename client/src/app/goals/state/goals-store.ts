import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { LoadState } from '../../applications/state/applications-store';
import { GoalsApi } from '../data/goals-api';
import { Goal, GoalRequest } from '../models/goal';

@Injectable({ providedIn: 'root' })
export class GoalsStore {
  private readonly api = inject(GoalsApi);

  private readonly items = signal<Goal[]>([]);
  private readonly state = signal<LoadState>('idle');

  readonly loadState = this.state.asReadonly();

  /** כל היעדים, לפי הסדר בכרטיס (השרת מחזיר אותם כבר מסודרים). */
  readonly goals = this.items.asReadonly();

  load(): void {
    this.state.set('loading');
    this.api.getAll().subscribe({
      next: (goals) => {
        this.items.set(goals);
        this.state.set('loaded');
      },
      error: () => this.state.set('error'),
    });
  }

  /** טוען רק אם עוד לא נטען, כדי שמעבר בין מסכים לא יטען הכול מחדש. */
  ensureLoaded(): void {
    if (this.state() === 'idle' || this.state() === 'error') {
      this.load();
    }
  }

  /** מחזיר Observable כי חלון העריכה צריך לדעת אם השמירה הצליחה. */
  replaceAll(requests: GoalRequest[]): Observable<Goal[]> {
    return this.api.replaceAll(requests).pipe(tap((goals) => this.items.set(goals)));
  }
}
