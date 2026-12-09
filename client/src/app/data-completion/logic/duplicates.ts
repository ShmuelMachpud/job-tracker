import { Organization } from '../../catalogs/models/catalog';
import { Person } from '../../people/models/person';
import { DUPLICATE_REASONS, DuplicatePair, DuplicateReason } from '../models/data-completion';

/** סיומות שלא מבדילות בין ארגונים, למשל "Wix בע״מ" ו־"Wix". אחרי הסרת המירכאות. */
const ORGANIZATION_SUFFIXES = new Set(['בעמ', 'ltd', 'inc', 'llc', 'corp', 'limited']);

/**
 * השם בצורה שמשווים: אותיות קטנות, בלי מירכאות וגרשיים, סימני פיסוק כרווח, רווח אחד בין מילים.
 * בארגון מוסרות גם סיומות כמו בע״מ ו־Ltd.
 */
export function comparableName(name: string, kind: 'person' | 'organization'): string {
  const words = name
    .toLocaleLowerCase()
    .replace(/["'`״׳]/g, '')
    .replace(/[.,\-_()/\\&|]/g, ' ')
    .split(/\s+/)
    .filter((word) => word !== '');
  return (
    kind === 'organization' ? words.filter((word) => !ORGANIZATION_SUFFIXES.has(word)) : words
  ).join(' ');
}

/**
 * האם שני שמות (אחרי comparableName) דומים:
 * זהים בלי רווחים ("CheckPoint" / "Check Point"), אותן מילים בסדר אחר ("כהן דנה" / "דנה כהן"),
 * כל המילים של אחד נמצאות בשני ("Check Point" / "Check Point Software"),
 * או הבדל קטן באותיות (שגיאת הקלדה). ככל שהשם ארוך יותר, מותר הבדל גדול יותר.
 */
export function similarNames(a: string, b: string): boolean {
  if (a === '' || b === '') {
    return false;
  }
  if (a.replaceAll(' ', '') === b.replaceAll(' ', '')) {
    return true;
  }

  const wordsA = a.split(' ');
  const wordsB = b.split(' ');
  if ([...wordsA].sort().join(' ') === [...wordsB].sort().join(' ')) {
    return true;
  }

  const [shorter, longer] = wordsA.length <= wordsB.length ? [wordsA, wordsB] : [wordsB, wordsA];
  if (shorter.join(' ').length >= 3 && shorter.every((word) => longer.includes(word))) {
    return true;
  }

  const shortest = Math.min(a.length, b.length);
  const allowed = shortest >= 10 ? 2 : shortest >= 5 ? 1 : 0;
  return allowed > 0 && editDistance(a, b) <= allowed;
}

/** כמה אותיות צריך להוסיף, למחוק או להחליף כדי להגיע מ־a ל־b (מרחק לוונשטיין). */
export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const replace = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, replace);
    }
    previous = current;
  }
  return previous[b.length];
}

/** מזהה לזוג, באותו סדר תמיד: כך "לא כפילות" שסומן נשאר מסומן גם כשהזוג מחושב מחדש. */
export function pairKey(firstId: string, secondId: string): string {
  return [firstId, secondId].sort().join('|');
}

/** אנשים שאולי הם אותו אדם: אותו פרופיל לינקדאין, אותו מייל, אותו טלפון, או שם זהה או דומה. */
export function findDuplicatePeople(people: readonly Person[]): DuplicatePair<Person>[] {
  return findPairs(people, (a, b) => {
    if (same(a.linkedIn, b.linkedIn, profileKey)) {
      return 'sameLinkedIn';
    }
    if (same(a.email, b.email, (email) => email.trim().toLocaleLowerCase())) {
      return 'sameEmail';
    }
    if (same(a.phone, b.phone, phoneKey)) {
      return 'samePhone';
    }
    return nameReason(comparableName(a.name, 'person'), comparableName(b.name, 'person'));
  });
}

/** ארגונים שאולי הם אותו ארגון: שם זהה או דומה, גם כשאחד חברה והשני חברת השמה. */
export function findDuplicateOrganizations(
  organizations: readonly Organization[],
): DuplicatePair<Organization>[] {
  return findPairs(organizations, (a, b) =>
    nameReason(comparableName(a.name, 'organization'), comparableName(b.name, 'organization')),
  );
}

/** כל זוג נבדק פעם אחת. הזוגות החזקים (לפי DUPLICATE_REASONS) ראשונים, ובתוכם לפי שם. */
function findPairs<T extends { id: string; name: string }>(
  items: readonly T[],
  reasonOf: (a: T, b: T) => DuplicateReason | null,
): DuplicatePair<T>[] {
  const pairs: DuplicatePair<T>[] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const reason = reasonOf(items[i], items[j]);
      if (reason) {
        const [first, second] = [items[i], items[j]].sort((a, b) =>
          a.name.localeCompare(b.name, 'he'),
        );
        pairs.push({ key: pairKey(first.id, second.id), first, second, reason });
      }
    }
  }
  return pairs.sort(
    (a, b) =>
      DUPLICATE_REASONS.indexOf(a.reason) - DUPLICATE_REASONS.indexOf(b.reason) ||
      a.first.name.localeCompare(b.first.name, 'he'),
  );
}

function nameReason(a: string, b: string): DuplicateReason | null {
  if (a !== '' && a === b) {
    return 'sameName';
  }
  return similarNames(a, b) ? 'similarName' : null;
}

/** שני ערכים קיימים שאחרי הנרמול זהים. ערך ריק לא נחשב זהה לשום דבר. */
function same(a: string | null, b: string | null, normalize: (value: string) => string): boolean {
  if (!a || !b) {
    return false;
  }
  const keyA = normalize(a);
  return keyA !== '' && keyA === normalize(b);
}

/** הכתובת של פרופיל, בלי https, www, / בסוף ופרמטרים. כמו ProfileKey בשרת. */
function profileKey(url: string): string {
  return url
    .split(/[?#]/)[0]
    .trim()
    .replace(/\/+$/, '')
    .toLocaleLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '');
}

/** רק הספרות, וקידומת 972 הופכת ל־0. מספר קצר מדי לא נחשב, כדי לא לחבר מספרים חלקיים. */
function phoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^972/, '0');
  return digits.length >= 7 ? digits : '';
}
