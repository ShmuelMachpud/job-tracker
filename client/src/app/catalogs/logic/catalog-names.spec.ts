import { findSameName } from './catalog-names';

describe('findSameName', () => {
  const items = [
    { id: 'o1', name: 'Wix' },
    { id: 'o2', name: 'Nisha' },
  ];

  it('finds another item with the same name, ignoring case and spaces', () => {
    expect(findSameName(items, '  wix ', null)).toEqual(items[0]);
  });

  it('does not match the item being edited, part of a name, or an empty name', () => {
    expect(findSameName(items, 'Wix', 'o1')).toBeNull();
    expect(findSameName(items, 'Wi', null)).toBeNull();
    expect(findSameName(items, ' ', null)).toBeNull();
  });
});
