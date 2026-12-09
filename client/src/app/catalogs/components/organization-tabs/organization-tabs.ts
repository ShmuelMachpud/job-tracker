import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { OrganizationsStore } from '../../state/catalog-store';

/** הלשוניות הפנימיות של "ארגונים": חברות וחברות השמה, עם מספר הארגונים בכל אחת. */
@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-organization-tabs',
  styleUrl: './organization-tabs.scss',
  templateUrl: './organization-tabs.html',
})
export class OrganizationTabs {
  protected readonly store = inject(OrganizationsStore);
}
