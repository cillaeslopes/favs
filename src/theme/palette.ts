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

  // Neutrals
  offWhite: '#F8F7FC',
  white: '#FFFFFF',
  ink: '#211B2D',
  gray: '#716B7C',
  lightGray: '#E9E5F0',
  inkScrim: 'rgba(33, 27, 45, 0.5)', // ink at 50%
} as const;
