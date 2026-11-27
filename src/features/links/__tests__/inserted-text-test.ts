import { insertedText } from '../services/inserted-text';

describe('insertedText', () => {
  it.each([
    ['', 'https://example.com', 'https://example.com'],
    ['exa', 'exam', 'm'],
    ['example', 'example.com', '.com'],
    ['see  now', 'see https://a.co now', 'https://a.co'],
    ['old.com', 'https://new.com', 'https://new'],
    ['aaa', 'aaaa', 'a'],
    ['example.com', 'example.co', ''],
    ['same', 'same', ''],
  ])('%p → %p inserts %p', (previous, next, expected) => {
    expect(insertedText(previous, next)).toBe(expected);
  });
});
