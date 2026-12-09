import { Component, computed, input, model } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { isFilterActive } from '../../logic/filter-applications';
import { ApplicationFilter, EMPTY_FILTER } from '../../models/application-filter';
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUSES,
  ApplicationStatus,
} from '../../models/application-status';
import { Organization, Platform } from '../../../catalogs/models/catalog';
import { Person } from '../../../people/models/person';

@Component({
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  selector: 'app-applications-filters',
  styleUrl: './applications-filters.scss',
  templateUrl: './applications-filters.html',
})
export class ApplicationsFilters {
  readonly filter = model.required<ApplicationFilter>();
  /** בלי פלטפורמות, לא מציגים את הסינון לפי פלטפורמה. */
  readonly platforms = input<Platform[]>([]);
  /** בלי ארגונים, לא מציגים את הסינון לפי ארגון. */
  readonly organizations = input<Organization[]>([]);
  /** בלי אנשים, לא מציגים את הסינון לפי איש קשר. */
  readonly people = input<Person[]>([]);

  protected readonly statuses = APPLICATION_STATUSES;
  protected readonly statusLabels = APPLICATION_STATUS_LABELS;
  protected readonly isActive = computed(() => isFilterActive(this.filter()));

  /** בבחירת ארגון, החברות וחברות ההשמה מופיעות בשתי קבוצות נפרדות. */
  protected readonly employers = computed(() =>
    this.organizations().filter((organization) => organization.type === 'employer'),
  );
  protected readonly agencies = computed(() =>
    this.organizations().filter((organization) => organization.type === 'agency'),
  );

  protected onQueryInput(event: Event): void {
    const query = (event.target as HTMLInputElement).value;
    this.filter.update((current) => ({ ...current, query }));
  }

  protected onStatusChange(status: ApplicationStatus | null): void {
    this.filter.update((current) => ({ ...current, status }));
  }

  protected onPlatformChange(platformId: string | null): void {
    this.filter.update((current) => ({ ...current, platformId }));
  }

  protected onOrganizationChange(organizationId: string | null): void {
    this.filter.update((current) => ({ ...current, organizationId }));
  }

  protected onPersonChange(personId: string | null): void {
    this.filter.update((current) => ({ ...current, personId }));
  }

  protected clear(): void {
    this.filter.set(EMPTY_FILTER);
  }
}
