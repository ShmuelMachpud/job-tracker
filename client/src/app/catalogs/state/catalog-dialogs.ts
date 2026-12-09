import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';

import {
  CatalogField,
  CatalogFormDialog,
  CatalogFormDialogData,
  CatalogFormDialogResult,
  CatalogFormValue,
} from '../components/catalog-form-dialog/catalog-form-dialog';
import {
  Organization,
  ORGANIZATION_TYPE_LABELS,
  ORGANIZATION_TYPES,
  OrganizationRequest,
  OrganizationType,
  Platform,
  PLATFORM_TEMPLATE_LABELS,
  PLATFORM_TEMPLATES,
  PlatformRequest,
} from '../models/catalog';
import { findSameName } from '../logic/catalog-names';
import { organizationLink } from '../logic/organization-link';
import { OrganizationsStore, PlatformsStore } from './catalog-store';

/** עמוד קריירה ותחום רלוונטיים רק לחברה מעסיקה. */
const isEmployer = (value: CatalogFormValue) => value['type'] === 'employer';

const ORGANIZATION_FIELDS: readonly CatalogField[] = [
  { key: 'name', label: 'שם', type: 'text', required: true },
  {
    key: 'type',
    label: 'סוג',
    type: 'select',
    required: true,
    options: ORGANIZATION_TYPES.map((value) => ({ value, label: ORGANIZATION_TYPE_LABELS[value] })),
  },
  {
    key: 'industry',
    label: 'תחום',
    type: 'text',
    placeholder: 'למשל סייבר, פינטק, AI',
    visibleWhen: isEmployer,
  },
  { key: 'website', label: 'אתר', type: 'url', placeholder: 'https://' },
  {
    key: 'careersUrl',
    label: 'עמוד קריירה',
    type: 'url',
    placeholder: 'https://',
    visibleWhen: isEmployer,
  },
  { key: 'phone', label: 'טלפון', type: 'tel' },
  { key: 'email', label: 'מייל', type: 'email' },
  {
    key: 'linkedIn',
    label: 'עמוד לינקדאין',
    type: 'url',
    placeholder: 'https://www.linkedin.com/company/...',
    full: true,
  },
  { key: 'notes', label: 'הערות', type: 'textarea' },
];

const PLATFORM_FIELDS: readonly CatalogField[] = [
  { key: 'name', label: 'שם', type: 'text', required: true },
  {
    key: 'template',
    label: 'תבנית',
    type: 'select',
    required: true,
    options: PLATFORM_TEMPLATES.map((value) => ({ value, label: PLATFORM_TEMPLATE_LABELS[value] })),
  },
  { key: 'website', label: 'אתר', type: 'url', placeholder: 'https://', full: true },
  { key: 'isActive', label: 'פעילה (מוצגת בבחירה במשרה)', type: 'toggle', full: true },
  { key: 'notes', label: 'הערות', type: 'textarea' },
];

/** פתיחת חלונות ההוספה והעריכה של הרשימות המנוהלות. */
@Injectable({ providedIn: 'root' })
export class CatalogDialogs {
  private readonly dialog = inject(MatDialog);
  private readonly organizations = inject(OrganizationsStore);
  private readonly platforms = inject(PlatformsStore);

  /** ארגון קיים לעריכה, או null להוספה. type: הסוג שמוצע לארגון חדש. */
  organization(
    organization: Organization | null,
    type: OrganizationType,
    deleteWarning?: string,
  ): Observable<CatalogFormDialogResult | undefined> {
    return this.open({
      itemLabel: ORGANIZATION_TYPE_LABELS[organization?.type ?? type],
      fields: ORGANIZATION_FIELDS,
      existing: organization ? { ...organization } : null,
      initial: { type },
      save: (value) =>
        organization
          ? this.organizations.update(organization.id, value as unknown as OrganizationRequest)
          : this.organizations.create(value as unknown as OrganizationRequest),
      delete: organization ? () => this.organizations.delete(organization.id) : undefined,
      deleteWarning,
      duplicateOf: (name) => {
        const same = findSameName(this.organizations.all(), name, organization?.id ?? null);
        return same ? { name: same.name, link: organizationLink(same) } : null;
      },
    });
  }

  platform(
    platform: Platform | null,
    deleteWarning?: string,
  ): Observable<CatalogFormDialogResult | undefined> {
    return this.open({
      itemLabel: 'פלטפורמה',
      fields: PLATFORM_FIELDS,
      existing: platform ? { ...platform } : null,
      initial: { template: 'jobBoard', isActive: true },
      save: (value) =>
        platform
          ? this.platforms.update(platform.id, value as unknown as PlatformRequest)
          : this.platforms.create(value as unknown as PlatformRequest),
      delete: platform ? () => this.platforms.delete(platform.id) : undefined,
      deleteWarning,
    });
  }

  private open(data: CatalogFormDialogData): Observable<CatalogFormDialogResult | undefined> {
    return this.dialog
      .open<CatalogFormDialog, CatalogFormDialogData, CatalogFormDialogResult>(CatalogFormDialog, {
        data,
        width: '640px',
        maxWidth: '95vw',
      })
      .afterClosed();
  }
}

export type { CatalogFormValue };
