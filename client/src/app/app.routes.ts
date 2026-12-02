import { Routes } from '@angular/router';

import { ApplicationsPage } from './applications/applications-page/applications-page';

export const routes: Routes = [
  { path: '', component: ApplicationsPage, title: 'משרות · JobTracker' },
  // שאר המסכים נטענים רק כשנכנסים אליהם, כדי שהמסך הראשי ייטען מהר
  {
    path: 'jobs/:id',
    title: 'משרה · JobTracker',
    loadComponent: () =>
      import('./applications/job-details-page/job-details-page').then((m) => m.JobDetailsPage),
  },
  {
    path: 'contacts',
    title: 'אנשי קשר · JobTracker',
    loadComponent: () =>
      import('./recruiters/recruiters-page/recruiters-page').then((m) => m.RecruitersPage),
  },
  {
    path: 'contacts/:id',
    title: 'איש קשר · JobTracker',
    loadComponent: () =>
      import('./recruiters/recruiter-details-page/recruiter-details-page').then(
        (m) => m.RecruiterDetailsPage,
      ),
  },
  {
    path: 'companies',
    title: 'חברות · JobTracker',
    loadComponent: () =>
      import('./catalogs/pages/companies-page/companies-page').then((m) => m.CompaniesPage),
  },
  {
    path: 'companies/:id',
    title: 'חברה · JobTracker',
    loadComponent: () =>
      import('./catalogs/pages/company-details-page/company-details-page').then(
        (m) => m.CompanyDetailsPage,
      ),
  },
  {
    path: 'agencies',
    title: 'חברות השמה · JobTracker',
    loadComponent: () =>
      import('./catalogs/pages/agencies-page/agencies-page').then((m) => m.AgenciesPage),
  },
  {
    path: 'agencies/:id',
    title: 'חברת השמה · JobTracker',
    loadComponent: () =>
      import('./catalogs/pages/agency-details-page/agency-details-page').then(
        (m) => m.AgencyDetailsPage,
      ),
  },
  {
    path: 'platforms',
    title: 'פלטפורמות · JobTracker',
    loadComponent: () =>
      import('./catalogs/pages/platforms-page/platforms-page').then((m) => m.PlatformsPage),
  },
  // כתובות ישנות, מלפני שהמגייסים נקראו אנשי קשר
  { path: 'recruiters', redirectTo: 'contacts' },
  { path: 'recruiters/:id', redirectTo: 'contacts/:id' },
  { path: '**', redirectTo: '' },
];
