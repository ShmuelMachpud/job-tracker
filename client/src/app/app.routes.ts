import { Routes } from '@angular/router';

import { HomePage } from './home/home-page/home-page';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'ראשי · JobTracker' },
  // שאר המסכים נטענים רק כשנכנסים אליהם, כדי שהמסך הראשי ייטען מהר
  {
    path: 'jobs',
    title: 'משרות · JobTracker',
    loadComponent: () =>
      import('./applications/applications-page/applications-page').then((m) => m.ApplicationsPage),
  },
  {
    path: 'jobs/:id',
    title: 'משרה · JobTracker',
    loadComponent: () =>
      import('./applications/job-details-page/job-details-page').then((m) => m.JobDetailsPage),
  },
  {
    path: 'people',
    title: 'אנשים · JobTracker',
    loadComponent: () => import('./people/people-page/people-page').then((m) => m.PeoplePage),
  },
  {
    path: 'people/:id',
    title: 'אדם · JobTracker',
    loadComponent: () =>
      import('./people/person-details-page/person-details-page').then((m) => m.PersonDetailsPage),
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
  {
    path: 'activities',
    title: 'פעולות · JobTracker',
    loadComponent: () =>
      import('./activities/activities-page/activities-page').then((m) => m.ActivitiesPage),
  },
  {
    path: 'data-completion',
    title: 'השלמת נתונים · JobTracker',
    loadComponent: () =>
      import('./data-completion/data-completion-page/data-completion-page').then(
        (m) => m.DataCompletionPage,
      ),
  },
  { path: 'organizations', redirectTo: 'companies' },
  // כתובות ישנות, מלפני שאנשי הקשר נקראו "אנשים" ולפני כן "מגייסים"
  { path: 'contacts', redirectTo: 'people' },
  { path: 'contacts/:id', redirectTo: 'people/:id' },
  { path: 'recruiters', redirectTo: 'people' },
  { path: 'recruiters/:id', redirectTo: 'people/:id' },
  { path: '**', redirectTo: '' },
];
