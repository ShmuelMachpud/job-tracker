import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { ApplicationsStore } from '../../applications/state/applications-store';
import { OrganizationsStore } from '../../catalogs/state/catalog-store';
import { PeopleStore } from '../../people/state/people-store';
import { SearchResult, searchAll } from '../logic/search-results';

/**
 * חיפוש כללי בסרגל העליון: אדם, ארגון או משרה לפי שם.
 * בדרך כלל מוצג רק אייקון, כדי שכל הלשוניות ייכנסו בסרגל. לחיצה פותחת את השדה מעל הלשוניות,
 * ויציאה מהשדה כשהוא ריק (או Esc) סוגרת אותו.
 * הרשימות נטענות רק כשפותחים את החיפוש, כדי שהמסך הראשון לא יחכה להן.
 */
@Component({
  imports: [MatAutocompleteModule, MatButtonModule, MatIconModule],
  selector: 'app-global-search',
  styleUrl: './global-search.scss',
  templateUrl: './global-search.html',
})
export class GlobalSearch {
  private readonly people = inject(PeopleStore);
  private readonly organizations = inject(OrganizationsStore);
  private readonly applications = inject(ApplicationsStore);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  private readonly input = viewChild<ElementRef<HTMLInputElement>>('input');

  protected readonly expanded = signal(false);
  protected readonly query = signal('');

  protected readonly groups = computed(() =>
    searchAll(this.query(), {
      people: this.people.people(),
      organizations: this.organizations.all(),
      jobs: this.applications.applications(),
    }),
  );

  /** פותח את השדה ומעביר אליו את הסמן. */
  protected expand(): void {
    this.load();
    this.expanded.set(true);
    afterNextRender(() => this.input()?.nativeElement.focus(), { injector: this.injector });
  }

  /** יציאה מהשדה: נסגר רק אם לא הוקלד בו כלום, כדי לא לאבד חיפוש באמצע. */
  protected collapseIfEmpty(): void {
    if (this.query().trim() === '') {
      this.collapse();
    }
  }

  protected collapse(): void {
    this.query.set('');
    this.expanded.set(false);
  }

  private load(): void {
    this.people.ensureLoaded();
    this.organizations.ensureLoaded();
    this.applications.ensureLoaded();
  }

  /** השדה מציג את מה שהוקלד, ולא את התוצאה שנבחרה. */
  protected displayNothing(): string {
    return '';
  }

  protected open(event: MatAutocompleteSelectedEvent): void {
    const result = event.option.value as SearchResult;
    this.collapse();
    this.router.navigate(result.link);
  }
}
