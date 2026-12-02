import { JobApplication } from '../models/job-application';

/** מה שנרשם (לפני הרשימה המנוהלת של החברות) כשהמודעה לא חשפה את שם החברה או את התפקיד. */
export const NOT_SPECIFIED = 'לא צוין';

export function isNotSpecified(value: string): boolean {
  return value.trim() === NOT_SPECIFIED;
}

/**
 * השם שמזהה משרה ברשימה. בדרך כלל זו החברה.
 * כשהחברה לא ידועה, "לא צוין" לא עוזר להבדיל בין משרות, ולכן מציגים את התפקיד,
 * ואם יש, גם דרך איזה מגייס הוגשה המועמדות.
 */
export function jobTitle(application: JobApplication, recruiterName: string | null = null): string {
  if (isKnownCompany(application)) {
    return application.companyName!;
  }
  const role = isNotSpecified(application.role) ? 'משרה בלי פרטים' : application.role;
  return recruiterName ? `${role} · דרך ${recruiterName}` : role;
}

/** השורה שמתחת לשם: התפקיד, או "חברה לא ידועה" כשהתפקיד כבר מופיע בשם. */
export function jobSubtitle(application: JobApplication): string {
  return isKnownCompany(application) ? application.role : 'חברה לא ידועה';
}

/** שם החברה לתצוגה, או "חברה לא ידועה". */
export function companyLabel(application: JobApplication): string {
  return isKnownCompany(application) ? application.companyName! : 'חברה לא ידועה';
}

function isKnownCompany(application: JobApplication): boolean {
  const name = application.companyName;
  return name !== null && name.trim() !== '' && !isNotSpecified(name);
}

/**
 * הקישור למשרה, רק כשהוא כתובת אינטרנט (http או https).
 * השדה נשמר כטקסט חופשי, ולכן ערך אחר (למשל "javascript:") לא מוצג כקישור.
 */
export function jobLink(application: JobApplication): string | null {
  const url = application.url?.trim();
  return url && /^https?:\/\/\S+$/i.test(url) ? url : null;
}
