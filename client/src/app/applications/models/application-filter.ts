import { ApplicationStatus } from './application-status';

export interface ApplicationFilter {
  query: string;
  status: ApplicationStatus | null;
  platformId: string | null;
  /** ארגון מכל סוג: המשרה מתאימה כשהוא החברה המעסיקה או חברת ההשמה שלה. */
  organizationId: string | null;
  personId: string | null;
}

export const EMPTY_FILTER: ApplicationFilter = {
  query: '',
  status: null,
  platformId: null,
  organizationId: null,
  personId: null,
};
