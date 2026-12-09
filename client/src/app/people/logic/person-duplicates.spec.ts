import { person } from '../testing/builders';
import { findPersonDuplicates, normalizeLinkedIn } from './person-duplicates';

describe('normalizeLinkedIn', () => {
  it('ignores the protocol, www, parameters, a trailing slash and letter case', () => {
    expect(normalizeLinkedIn('https://www.LinkedIn.com/in/Dana-Cohen/?utm=x')).toBe(
      'linkedin.com/in/dana-cohen',
    );
    expect(normalizeLinkedIn('linkedin.com/in/dana-cohen')).toBe('linkedin.com/in/dana-cohen');
  });
});

describe('findPersonDuplicates', () => {
  const dana = person({ id: 'dana', name: 'Dana Cohen', linkedIn: null });
  const rina = person({
    id: 'rina',
    name: 'Rina',
    linkedIn: 'https://www.linkedin.com/in/rina/',
  });

  it('finds a person with the same name, ignoring case and spaces', () => {
    const result = findPersonDuplicates([dana, rina], { name: ' dana cohen ', linkedIn: '' }, null);

    expect(result).toEqual([{ person: dana, by: 'name' }]);
  });

  it('finds a person with the same LinkedIn under another name', () => {
    const result = findPersonDuplicates(
      [dana, rina],
      { name: 'Rina Levi', linkedIn: 'linkedin.com/in/rina' },
      null,
    );

    expect(result).toEqual([{ person: rina, by: 'linkedIn' }]);
  });

  it('lists a person who matches both once, by LinkedIn', () => {
    const result = findPersonDuplicates(
      [rina],
      { name: 'rina', linkedIn: 'https://linkedin.com/in/rina' },
      null,
    );

    expect(result).toEqual([{ person: rina, by: 'linkedIn' }]);
  });

  it('does not warn about the person being edited, or about empty fields', () => {
    expect(findPersonDuplicates([dana], { name: 'Dana Cohen', linkedIn: '' }, 'dana')).toEqual([]);
    expect(findPersonDuplicates([dana], { name: '', linkedIn: '' }, null)).toEqual([]);
  });
});
