import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** הלשוניות הפנימיות של "ארגונים": חברות וחברות השמה. */
@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-organization-tabs',
  styleUrl: './organization-tabs.scss',
  templateUrl: './organization-tabs.html',
})
export class OrganizationTabs {}
