import { buildShareText } from '../services/share-text';

describe('buildShareText', () => {
  it('lists each link as "Title (url)" under the title', () => {
    expect(
      buildShareText('Recipes to try', [
        { title: 'Sourdough', url: 'https://example.com/sourdough' },
        { title: 'Pão de queijo (fácil)', url: 'https://example.com/pao' },
      ]),
    ).toBe(
      'Recipes to try\n\nSourdough (https://example.com/sourdough)\n' +
        'Pão de queijo (fácil) (https://example.com/pao)',
    );
  });
});
