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
  Agency,
  AgencyRequest,
  Company,
  CompanyRequest,
  Platform,
  PLATFORM_TEMPLATE_LABELS,
  PLATFORM_TEMPLATES,
  PlatformRequest,
} from '../models/catalog';
import { AgenciesStore, CompaniesStore, PlatformsStore } from './catalog-store';

const COMPANY_FIELDS: readonly CatalogField[] = [
  { key: 'name', label: 'שם', type: 'text', required: true },
  { key: 'industry', label: 'תחום', type: 'text', placeholder: 'למשל סייבר, פינטק, AI' },
  { key: 'website', label: 'אתר', type: 'url', placeholder: 'https://' },
  { key: 'careersUrl', label: 'עמוד קריירה', type: 'url', placeholder: 'https://' },
  {
    key: 'linkedIn',
    label: 'עמוד לינקדאין',
    type: 'url',
    placeholder: 'https://www.linkedin.com/company/...',
    full: true,
  },
  { key: 'notes', label: 'הערות', type: 'textarea' },
];

const AGENCY_FIELDS: readonly CatalogField[] = [
  { key: 'name', label: 'שם', type: 'text', required: true },
  { key: 'website', label: 'אתר', type: 'url', placeholder: 'https://' },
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
  private readonly companies = inject(CompaniesStore);
  private readonly agencies = inject(AgenciesStore);
  private readonly platforms = inject(PlatformsStore);

  company(
    company: Company | null,
    deleteWarning?: string,
  ): Observable<CatalogFormDialogResult | undefined> {
    return this.open({
      itemLabel: 'חברה',
      fields: COMPANY_FIELDS,
      existing: company ? { ...company } : null,
      save: (value) =>
        company
          ? this.companies.update(company.id, value as unknown as CompanyRequest)
          : this.companies.create(value as unknown as CompanyRequest),
      delete: company ? () => this.companies.delete(company.id) : undefined,
      deleteWarning,
    });
  }

  agency(
    agency: Agency | null,
    deleteWarning?: string,
  ): Observable<CatalogFormDialogResult | undefined> {
    return this.open({
      itemLabel: 'חברת השמה',
      fields: AGENCY_FIELDS,
      existing: agency ? { ...agency } : null,
      save: (value) =>
        agency
          ? this.agencies.update(agency.id, value as unknown as AgencyRequest)
          : this.agencies.create(value as unknown as AgencyRequest),
      delete: agency ? () => this.agencies.delete(agency.id) : undefined,
      deleteWarning,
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
