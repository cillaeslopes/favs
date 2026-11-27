import { findByName, nameKey } from '../services/names';

describe('nameKey', () => {
  it('ignores case, surrounding spaces and repeated inner spaces', () => {
    expect(nameKey('  Reading   List ')).toBe(nameKey('reading list'));
  });

  it('treats composed and decomposed accents as the same', () => {
    expect(nameKey('Música')).toBe(nameKey('Música'));
  });

  it('keeps accents meaningful', () => {
    expect(nameKey('Música')).not.toBe(nameKey('Musica'));
  });
});

describe('findByName', () => {
  it('finds an item by name, or nothing', () => {
    const items = [
      { id: 'a', name: 'Weekend' },
      { id: 'b', name: 'Work' },
    ];

    expect(findByName(items, ' WORK ')).toBe(items[1]);
    expect(findByName(items, 'Workout')).toBeUndefined();
  });
});
