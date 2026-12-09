import { sortBy } from './sorting';

interface Row {
  id: string;
  value: number | null;
}

const rows: Row[] = [
  { id: 'b', value: 2 },
  { id: 'none', value: null },
  { id: 'a', value: 1 },
  { id: 'c', value: 3 },
];

describe('sortBy', () => {
  it('sorts from small to large, and rows without a value last', () => {
    const sorted = sortBy(rows, { column: 'value', direction: 'asc' }, (row) => row.value);

    expect(sorted.map((row) => row.id)).toEqual(['a', 'b', 'c', 'none']);
  });

  it('keeps rows without a value last also when sorting from large to small', () => {
    const sorted = sortBy(rows, { column: 'value', direction: 'desc' }, (row) => row.value);

    expect(sorted.map((row) => row.id)).toEqual(['c', 'b', 'a', 'none']);
  });

  it('compares text in Hebrew order', () => {
    const sorted = sortBy(
      [{ name: 'גלית' }, { name: 'אבי' }, { name: 'בתיה' }],
      { column: 'name', direction: 'asc' },
      (row) => row.name,
    );

    expect(sorted.map((row) => row.name)).toEqual(['אבי', 'בתיה', 'גלית']);
  });
});
