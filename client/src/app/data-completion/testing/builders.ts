import { Organization } from '../../catalogs/models/catalog';

/** נתוני בדיקה: ערכי ברירת מחדל סבירים, וכל בדיקה משנה רק את מה שחשוב לה. */
export function organization(overrides: Partial<Organization> = {}): Organization {
  return {
    id: 'o1',
    name: 'Acme',
    type: 'employer',
    website: null,
    careersUrl: null,
    linkedIn: null,
    industry: null,
    phone: null,
    email: null,
    notes: null,
    createdAt: '2026-11-01T10:00:00+00:00',
    updatedAt: '2026-11-01T10:00:00+00:00',
    ...overrides,
  };
}
