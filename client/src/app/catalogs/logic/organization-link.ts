import { Organization } from '../models/catalog';

/** הכתובת של העמוד של הארגון: חברת השמה תחת /agencies, וחברה מעסיקה תחת /companies. */
export function organizationLink(organization: Organization): string[] {
  return [organization.type === 'agency' ? '/agencies' : '/companies', organization.id];
}
