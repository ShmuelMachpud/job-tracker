export const APPLICATION_STATUSES = [
  'notApplied',
  'applied',
  'cvReceived',
  'screening',
  'interview',
  'homeTask',
  'offer',
  'rejected',
  'noResponse',
  'recruiterOutreach',
  'notRelevant',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  notApplied: 'טרם הוגשה',
  applied: 'הוגש',
  cvReceived: 'התקבלו קו"ח',
  screening: 'סינון ראשוני',
  interview: 'ראיון',
  homeTask: 'מטלת בית',
  offer: 'הצעה',
  rejected: 'נדחה',
  noResponse: 'אין מענה',
  recruiterOutreach: 'פנייה ממגייסת',
  notRelevant: 'לא רלוונטי',
};
