import { person } from '../../people/testing/builders';
import { organization } from '../testing/builders';
import {
  comparableName,
  editDistance,
  findDuplicateOrganizations,
  findDuplicatePeople,
  pairKey,
  similarNames,
} from './duplicates';

describe('comparableName', () => {
  it('ignores case, quotes, punctuation and extra spaces', () => {
    expect(comparableName("  Dana   O'Brien-Cohen ", 'person')).toBe('dana obrien cohen');
  });

  it('drops company suffixes only for organizations', () => {
    expect(comparableName('וויקס בע״מ', 'organization')).toBe('וויקס');
    expect(comparableName('Wix Ltd.', 'organization')).toBe('wix');
    expect(comparableName('Ltd Cohen', 'person')).toBe('ltd cohen');
  });
});

describe('similarNames', () => {
  it('matches names that differ only in spaces', () => {
    expect(similarNames('checkpoint', 'check point')).toBe(true);
  });

  it('matches the same words in another order', () => {
    expect(similarNames('כהן דנה', 'דנה כהן')).toBe(true);
  });

  it('matches when all the words of one name are in the other', () => {
    expect(similarNames('check point', 'check point software')).toBe(true);
  });

  it('allows one typo in a name of 5 to 9 letters, and two from 10 letters', () => {
    expect(similarNames('microsoft', 'microsfot')).toBe(false);
    expect(similarNames('microsoft', 'micrsoft')).toBe(true);
  });

  it('does not match short different names', () => {
    expect(similarNames('hp', 'ibm')).toBe(false);
    expect(similarNames('dan', 'don')).toBe(false);
  });
});

describe('editDistance', () => {
  it('counts insertions, deletions and replacements', () => {
    expect(editDistance('kitten', 'sitting')).toBe(3);
    expect(editDistance('', 'abc')).toBe(3);
  });
});

describe('findDuplicatePeople', () => {
  it('finds the same LinkedIn profile written differently', () => {
    const result = findDuplicatePeople([
      person({ id: 'a', name: 'דנה', linkedIn: 'https://www.linkedin.com/in/dana/' }),
      person({ id: 'b', name: 'Dana L', linkedIn: 'http://linkedin.com/in/Dana?trk=x' }),
    ]);

    expect(result.map((pair) => pair.reason)).toEqual(['sameLinkedIn']);
  });

  it('finds the same phone with and without the country code', () => {
    const result = findDuplicatePeople([
      person({ id: 'a', name: 'יוסי', phone: '+972-50-1234567' }),
      person({ id: 'b', name: 'משה', phone: '050 123 4567' }),
    ]);

    expect(result.map((pair) => pair.reason)).toEqual(['samePhone']);
  });

  it('puts stronger reasons first', () => {
    const result = findDuplicatePeople([
      person({ id: 'a', name: 'רוני לוי' }),
      person({ id: 'b', name: 'לוי רוני' }),
      person({ id: 'c', name: 'אבי', email: 'X@Y.com' }),
      person({ id: 'd', name: 'מיכל', email: 'x@y.com' }),
    ]);

    expect(result.map((pair) => pair.reason)).toEqual(['sameEmail', 'similarName']);
  });

  it('ignores people with nothing in common', () => {
    expect(
      findDuplicatePeople([person({ id: 'a', name: 'דנה' }), person({ id: 'b', name: 'יוסי' })]),
    ).toEqual([]);
  });
});

describe('findDuplicateOrganizations', () => {
  it('finds the same name across types, with a stable key', () => {
    const result = findDuplicateOrganizations([
      organization({ id: 'z', name: 'Wix', type: 'employer' }),
      organization({ id: 'a', name: 'WIX Ltd', type: 'agency' }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].reason).toBe('sameName');
    expect(result[0].key).toBe(pairKey('z', 'a'));
    expect(pairKey('z', 'a')).toBe(pairKey('a', 'z'));
  });
});
