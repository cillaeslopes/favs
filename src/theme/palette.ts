/**
 * Raw color palette — the single source of truth for color values.
 *
 * Don't use these directly in components: use the semantic tokens in `colors.ts`, which say
 * what a color is for. Change a value here and every role that uses it follows.
 */
export const palette = {
  // Brand
  purple: '#5E17EB',
  yellow: '#FFC700',
  deepPurple: '#3D0CA8',

  // Supporting
  lightPurple: '#EFE8FF',
  lightYellow: '#FFF4C2',

  // Feedback
  red: '#FF3131',

  // Image placeholders (with red; never the logo's purple or yellow)
  tangerine: '#FF7A1A',
  pink: '#FF4FA3',
  green: '#2BB673',
  teal: '#14A3B8',
  blue: '#2F80ED',

  /**
   * Collection colors: vivid hues spread around the color wheel, as saturated as screens show at
   * each lightness, plus one dark neutral. Picked in OKLCH so that every pair stays visibly
   * different (OKLab distance ≥ 0.1) and the icon on top reaches ≥ 3:1: light colors take a dark
   * icon, dark ones a white icon (see `collectionIconColors`). Tests check both.
   */
  collection: {
    crimson: '#AD103A',
    red: '#EC1A23',
    orange: '#FC7A27',
    yellow: '#FDC934',
    lime: '#A4E235',
    green: '#1B8D10',
    teal: '#12827D',
    aqua: '#26D8D1',
    sky: '#1DACE4',
    blue: '#0A58EA',
    navy: '#0519A8',
    purple: '#5E17EB', // the brand purple
    violet: '#AA4BFA',
    fuchsia: '#CE19C8',
    rose: '#C81478',
    pink: '#FC5C99',
    graphite: '#303142',
  },

  // Neutrals
  offWhite: '#F8F7FC',
  white: '#FFFFFF',
  ink: '#211B2D',
  gray: '#716B7C',
  lightGray: '#E9E5F0',
  inkScrim: 'rgba(33, 27, 45, 0.5)', // ink at 50%
} as const;
