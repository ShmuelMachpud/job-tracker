import { ApplicationStatus } from '../models/application-status';
import { JobApplication } from '../models/job-application';

/** משרות שהתהליך בהן נגמר בלי הצעה, או שלא רציתי להמשיך בהן. */
const CLOSED: ReadonlySet<ApplicationStatus> = new Set(['rejected', 'noResponse', 'notRelevant']);

/** שלבים שמשמעותם שהגעת לראיון או הלאה. */
const INTERVIEW_STAGE: ReadonlySet<ApplicationStatus> = new Set(['interview', 'homeTask', 'offer']);

/**
 * סטטוסים שאינם תגובה מהחברה. כל סטטוס אחר, גם "נדחה", הוא תגובה.
 * "התקבלו קו"ח" הוא בדרך כלל אישור אוטומטי, ולכן לא נחשב תגובה.
 */
const NO_RESPONSE: ReadonlySet<ApplicationStatus> = new Set([
  'notApplied',
  'applied',
  'cvReceived',
  'noResponse',
  'recruiterOutreach',
  'notRelevant',
]);

/** סטטוסים שבהם עוד לא שלחתי קורות חיים. */
const NOT_SUBMITTED: ReadonlySet<ApplicationStatus> = new Set([
  'notApplied',
  'recruiterOutreach',
  'notRelevant',
]);

export function isClosed(status: ApplicationStatus): boolean {
  return CLOSED.has(status);
}

export function reachedInterview(application: JobApplication): boolean {
  return everHad(application, (status) => INTERVIEW_STAGE.has(status));
}

export function gotResponse(application: JobApplication): boolean {
  return everHad(application, (status) => !NO_RESPONSE.has(status));
}

/** בודק את הסטטוס הנוכחי וגם את ההיסטוריה, כי משרה שנדחתה אחרי ראיון עדיין הגיעה לראיון. */
function everHad(
  application: JobApplication,
  matches: (status: ApplicationStatus) => boolean,
): boolean {
  return (
    matches(application.status) || application.history.some((change) => matches(change.status))
  );
}

/** הגשתי, עכשיו או בעבר: משרה שסומנה "לא רלוונטי" אחרי שהגשתי עדיין נספרת. */
export function wasSubmitted(application: JobApplication): boolean {
  return everHad(application, (status) => !NOT_SUBMITTED.has(status));
}

/** סטטוסים שבהם התאריך במשרה הוא לא תאריך הגשה. */
export function isBeforeApplying(status: ApplicationStatus): boolean {
  return NOT_SUBMITTED.has(status);
}
