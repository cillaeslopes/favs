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

  // Collection colors (with purple, deepPurple and the placeholders). All ≥ 3:1 against white,
  // the icon drawn on top.
  plum: '#6A1B9A',
  magenta: '#9C27B0',
  crimson: '#C2185B',
  rust: '#D84315',
  gold: '#B8860B',
  olive: '#5D6B1E',
  forest: '#2E7D32',
  lagoon: '#00838F',
  ocean: '#0277BD',
  navy: '#1F3A93',
  brown: '#795548',
  slate: '#546E7A',
  graphite: '#37474F',

  // Neutrals
  offWhite: '#F8F7FC',
  white: '#FFFFFF',
  ink: '#211B2D',
  gray: '#716B7C',
  lightGray: '#E9E5F0',
  inkScrim: 'rgba(33, 27, 45, 0.5)', // ink at 50%
} as const;
