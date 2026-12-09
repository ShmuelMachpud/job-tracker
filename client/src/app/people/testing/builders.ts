import { JobApplication } from '../../applications/models/job-application';
import { Person } from '../models/person';

/** נתוני בדיקה: ערכי ברירת מחדל סבירים, וכל בדיקה משנה רק את מה שחשוב לה. */

export function person(overrides: Partial<Person> = {}): Person {
  return {
    id: 'r1',
    name: 'דנה',
    affiliation: 'employee',
    organizationId: null,
    title: null,
    phone: null,
    email: null,
    linkedIn: null,
    notes: null,
    lastContactAt: null,
    nextAction: null,
    nextActionAt: null,
    createdAt: '2026-11-01T10:00:00+00:00',
    updatedAt: '2026-11-01T10:00:00+00:00',
    ...overrides,
  };
}

export function job(overrides: Partial<JobApplication> = {}): JobApplication {
  return {
    id: 'j1',
    employerId: 'c1',
    employerName: 'Acme',
    role: 'Backend',
    appliedAt: '2026-11-01',
    appliedTime: null,
    platformId: null,
    agencyId: null,
    publisher: null,
    url: null,
    postingKind: null,
    applyMethod: null,
    applyUrl: null,
    appliedTo: null,
    location: null,
    workMode: null,
    description: null,
    people: [],
    salary: null,
    nextAction: null,
    nextActionAt: null,
    notes: null,
    status: 'applied',
    history: [],
    createdAt: '2026-11-01T10:00:00+00:00',
    updatedAt: '2026-11-01T10:00:00+00:00',
    ...overrides,
  };
}
