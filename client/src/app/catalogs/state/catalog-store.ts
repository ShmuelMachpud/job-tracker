import { computed, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { LoadState } from '../../applications/state/applications-store';
import { CatalogApi } from '../data/catalog-api';
import {
  Agency,
  AgencyRequest,
  CatalogItem,
  Company,
  CompanyRequest,
  Platform,
  PlatformRequest,
} from '../models/catalog';
import { normalizeName } from '../logic/catalog-names';

/**
 * רשימה מנוהלת בזיכרון: מקור האמת של המסכים. אותו קוד לחברות, לחברות השמה ולפלטפורמות.
 */
export abstract class CatalogStore<T extends CatalogItem, TRequest> {
  protected abstract readonly api: CatalogApi<T, TRequest>;

  private readonly items = signal<T[]>([]);
  private readonly state = signal<LoadState>('idle');

  readonly loadState = this.state.asReadonly();

  /** כל הפריטים, לפי שם. */
  readonly all = computed(() =>
    [...this.items()].sort((a, b) => a.name.localeCompare(b.name, 'he')),
  );

  readonly byId = computed(() => new Map(this.items().map((item) => [item.id, item])));

  /** חיפוש לפי שם, בלי הבדל בין אותיות גדולות וקטנות ובלי רווחים בקצוות. */
  readonly byName = computed(
    () => new Map(this.items().map((item) => [normalizeName(item.name), item])),
  );

  load(): void {
    this.state.set('loading');
    this.api.getAll().subscribe({
      next: (items) => {
        this.items.set(items);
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

  /** השם, או null כשאין מזהה או שהפריט לא נמצא. */
  nameOf(id: string | null): string | null {
    return id ? (this.byId().get(id)?.name ?? null) : null;
  }

  /**
   * השרת יוצר פריט חדש כשנשמר שם שלא קיים (למשל חברה חדשה מטופס משרה).
   * אחרי שמירה כזו טוענים מחדש, כדי שהפריט החדש יופיע.
   */
  refreshIfUnknown(name: string | null): void {
    if (name && !this.byName().has(normalizeName(name))) {
      this.load();
    }
  }

  create(request: TRequest): Observable<T> {
    return this.api
      .create(request)
      .pipe(tap((created) => this.items.update((list) => [...list, created])));
  }

  update(id: string, request: TRequest): Observable<T> {
    return this.api
      .update(id, request)
      .pipe(
        tap((updated) =>
          this.items.update((list) => list.map((item) => (item.id === id ? updated : item))),
        ),
      );
  }

  delete(id: string): Observable<void> {
    return this.api
      .delete(id)
      .pipe(tap(() => this.items.update((list) => list.filter((item) => item.id !== id))));
  }
}

@Injectable({ providedIn: 'root' })
export class CompaniesStore extends CatalogStore<Company, CompanyRequest> {
  protected readonly api = new CatalogApi<Company, CompanyRequest>('companies');
}

@Injectable({ providedIn: 'root' })
export class AgenciesStore extends CatalogStore<Agency, AgencyRequest> {
  protected readonly api = new CatalogApi<Agency, AgencyRequest>('agencies');
}

@Injectable({ providedIn: 'root' })
export class PlatformsStore extends CatalogStore<Platform, PlatformRequest> {
  protected readonly api = new CatalogApi<Platform, PlatformRequest>('platforms');

  /** הפלטפורמות שמוצגות בבחירה: הפעילות, ובנוסף זו שכבר נבחרה (גם אם הפסיקה להיות פעילה). */
  choicesFor(selectedId: string | null): Platform[] {
    return this.all().filter((platform) => platform.isActive || platform.id === selectedId);
  }
}
