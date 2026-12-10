import { INSTAGRAM, MAILTO } from '../../os/open.js';

/* who took the photographs — shown in every version of the case list */
export const AUTHOR = {
  name: 'Anastasia',
  role: 'Photographer',
  city: 'Warsaw, Poland',
  line: 'Portraits, editorial and fashion — film and digital.',
  bio: 'I photograph real people in honest light, with a little grain. Every series starts with a face and a mood, and ends as a small world of its own.',
  open: 'Commissions open for 2027',
  instagram: INSTAGRAM,
  email: MAILTO,
  handle: '@' + (INSTAGRAM.replace(/\/$/, '').split('/').pop() || 'anastasia')
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647);
