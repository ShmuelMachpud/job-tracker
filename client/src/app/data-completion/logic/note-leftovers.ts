import { JobApplication } from '../../applications/models/job-application';
import { LeftoverKind, NoteLeftover } from '../models/data-completion';

/**
 * איך מתחילה כל שורה שההסבה לרשימות המנוהלות (AddCatalogsAndContacts) כתבה בהערות:
 * "מקור" שלא היה שם של פלטפורמה, ו"איש קשר" שנכתב כטקסט חופשי.
 */
const PREFIXES: Record<LeftoverKind, string> = {
  source: 'מקור:',
  contact: 'איש קשר:',
};

export const LEFTOVER_KIND_LABELS: Record<LeftoverKind, string> = {
  source: 'מקור',
  contact: 'איש קשר',
};

/** כל השורות שנשארו מההסבות בהערות של המשרות. */
export function findNoteLeftovers(jobs: readonly JobApplication[]): NoteLeftover[] {
  return jobs.flatMap((job) =>
    (job.notes ?? '').split('\n').flatMap((raw) => {
      const line = raw.trim();
      const kind = leftoverKind(line);
      const value = kind ? line.slice(PREFIXES[kind].length).trim() : '';
      return kind && value !== '' ? [{ job, kind, line, value }] : [];
    }),
  );
}

function leftoverKind(line: string): LeftoverKind | null {
  return (
    (Object.keys(PREFIXES) as LeftoverKind[]).find((kind) => line.startsWith(PREFIXES[kind])) ??
    null
  );
}
