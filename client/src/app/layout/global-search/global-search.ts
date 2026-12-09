import { Component, computed, inject, signal } from '@angular/core';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { ApplicationsStore } from '../../applications/state/applications-store';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { PeopleStore } from '../../people/state/people-store';
import { SearchResult, searchAll } from '../logic/search-results';

/**
 * חיפוש כללי בסרגל העליון: אדם, ארגון או משרה לפי שם.
 * הרשימות נטענות רק כשנכנסים לשדה, כדי שהמסך הראשון לא יחכה להן.
 */
@Component({
  imports: [MatAutocompleteModule, MatIconModule],
  selector: 'app-global-search',
  styleUrl: './global-search.scss',
  templateUrl: './global-search.html',
})
export class GlobalSearch {
  private readonly people = inject(PeopleStore);
  private readonly organizations = inject(OrganizationsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly router = inject(Router);

  protected readonly query = signal('');

  protected readonly groups = computed(() =>
    searchAll(this.query(), {
      people: this.people.people(),
      organizations: this.organizations.all(),
      jobs: this.applications.applications(),
    }),
  );

  protected load(): void {
    this.people.ensureLoaded();
    this.organizations.ensureLoaded();
    this.applications.ensureLoaded();
  }

  /** השדה מציג את מה שהוקלד, ולא את התוצאה שנבחרה. */
  protected displayNothing(): string {
    return '';
  }

  protected open(event: MatAutocompleteSelectedEvent, input: HTMLInputElement): void {
    const result = event.option.value as SearchResult;
    this.query.set('');
    input.value = '';
    input.blur();
    this.router.navigate(result.link);
  }
}
