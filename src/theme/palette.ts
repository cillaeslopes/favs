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

  // Neutrals
  offWhite: '#F8F7FC',
  white: '#FFFFFF',
  ink: '#211B2D',
  gray: '#716B7C',
  lightGray: '#E9E5F0',
} as const;
