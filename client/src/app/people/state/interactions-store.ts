import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { LoadState } from '../../applications/state/applications-store';
import { InteractionsApi } from '../data/interactions-api';
import { sortInteractions } from '../logic/interactions';
import { Interaction, InteractionRequest, InteractionResponse } from '../models/interaction';
import { Person } from '../models/person';
import { PeopleStore } from './people-store';

@Injectable({ providedIn: 'root' })
export class InteractionsStore {
  private readonly api = inject(InteractionsApi);
  private readonly people = inject(PeopleStore);

  private readonly items = signal<Interaction[]>([]);
  private readonly state = signal<LoadState>('idle');

  readonly loadState = this.state.asReadonly();

  /**
   * כל הרשומות, החדשה ביותר למעלה.
   * רשומות של מגייס שנמחק לא מוצגות: השרת כבר מחק אותן, וכאן לא צריך לטעון מחדש.
   */
  readonly interactions = computed(() => {
    const people = this.people.byId();
    return sortInteractions(this.items().filter((item) => people.has(item.personId)));
  });

  load(): void {
    this.state.set('loading');
    this.api.getAll().subscribe({
      next: (interactions) => {
        this.items.set(interactions);
        this.state.set('loaded');
      },
      error: () => this.state.set('error'),
    });
  }

  ensureLoaded(): void {
    if (this.state() === 'idle' || this.state() === 'error') {
      this.load();
    }
  }

  /** השרת מעדכן גם את המגייס (קשר אחרון, פעולה הבאה), ולכן מעדכנים גם אותו בזיכרון. */
  create(request: InteractionRequest): Observable<InteractionResponse> {
    return this.api.create(request).pipe(
      tap(({ interaction, person }) => {
        this.items.update((list) => [...list, interaction]);
        this.people.replace(person);
      }),
    );
  }

  update(id: string, request: InteractionRequest): Observable<InteractionResponse> {
    return this.api.update(id, request).pipe(
      tap(({ interaction, person }) => {
        this.items.update((list) =>
          list.map((item) => (item.id === interaction.id ? interaction : item)),
        );
        this.people.replace(person);
      }),
    );
  }

  /** השרת מחשב מחדש את "קשר אחרון" של המגייס, ומחזיר אותו. */
  delete(id: string): Observable<Person> {
    return this.api.delete(id).pipe(
      tap((person) => {
        this.items.update((list) => list.filter((item) => item.id !== id));
        this.people.replace(person);
      }),
    );
  }
}
