import {
  IsoDate,
  IsoDateTime,
  IsoTime,
  JobApplication,
} from '../../applications/models/job-application';
import { Person } from '../../people/models/person';

export const ACTIVITY_TYPES = [
  'sentCv',
  'sentMessage',
  'receivedMessage',
  'connectionRequestSent',
  'connectionAccepted',
  'phoneCall',
  'interview',
  'receivedAnswer',
  'other',
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  sentCv: 'שלחתי קו״ח',
  sentMessage: 'שלחתי הודעה',
  receivedMessage: 'קיבלתי הודעה',
  connectionRequestSent: 'שלחתי בקשת התחברות',
  connectionAccepted: 'הבקשה התקבלה',
  phoneCall: 'שיחת טלפון',
  interview: 'ראיון',
  receivedAnswer: 'קיבלתי תשובה',
  other: 'אחר',
};

/** אייקון של Material לכל סוג פעולה. */
export const ACTIVITY_TYPE_ICONS: Record<ActivityType, string> = {
  sentCv: 'description',
  sentMessage: 'send',
  receivedMessage: 'inbox',
  connectionRequestSent: 'person_add',
  connectionAccepted: 'how_to_reg',
  phoneCall: 'call',
  interview: 'groups',
  receivedAnswer: 'mark_email_read',
  other: 'more_horiz',
};

/** פעולות שבהן פנו אליי (ולא אני פניתי). מוצגות בצבע אחר בציר הזמן. */
export const INCOMING_ACTIVITY_TYPES: ReadonlySet<ActivityType> = new Set([
  'receivedMessage',
  'connectionAccepted',
  'receivedAnswer',
]);

export const ACTIVITY_CHANNELS = [
  'phone',
  'email',
  'whatsApp',
  'linkedIn',
  'meeting',
  'other',
] as const;

export type ActivityChannel = (typeof ACTIVITY_CHANNELS)[number];

export const ACTIVITY_CHANNEL_LABELS: Record<ActivityChannel, string> = {
  phone: 'טלפון',
  email: 'מייל',
  whatsApp: 'וואטסאפ',
  linkedIn: 'LinkedIn',
  meeting: 'פגישה',
  other: 'אחר',
};

/** מקביל ל־Activity בשרת. */
export interface Activity {
  id: string;
  type: ActivityType;
  date: IsoDate;
  /** השעה ביום. null = לא ידועה (פעולות מלפני שהשדה נוסף). */
  time: IsoTime | null;
  /** null = לא צוין. */
  channel: ActivityChannel | null;
  /** חובה רק בפעולה מסוג "אחר". */
  summary: string | null;
  personId: string | null;
  applicationId: string | null;
  organizationId: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface NextActionUpdate {
  action: string | null;
  at: IsoDate | null;
}

/** מה שהאתר שולח ביצירה ובעדכון. מקביל ל־ActivityRequest בשרת. */
export interface ActivityRequest {
  type: ActivityType;
  date: IsoDate;
  time: IsoTime | null;
  channel: ActivityChannel | null;
  summary: string | null;
  personId: string | null;
  applicationId: string | null;
  organizationId: string | null;
  /** null: לא לגעת בפעולה הבאה של האדם. */
  nextAction: NextActionUpdate | null;
}

/**
 * מקביל ל־ActivityChanges בשרת: מה שהשתנה בגלל הפעולה.
 * people: האנשים שהתעדכנו ("קשר אחרון", פעולה הבאה).
 * application: המשרה, אם "שלחתי קו״ח" העביר אותה ל"הוגש".
 */
export interface ActivityChanges {
  people: Person[];
  application: JobApplication | null;
}

/** מקביל ל־ActivityResponse בשרת. */
export interface ActivityResponse {
  activity: Activity;
  changes: ActivityChanges;
}
