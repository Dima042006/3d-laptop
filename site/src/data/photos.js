import { CASES } from './cases.js';
import { asset } from '../lib/device.js';

export { CASES };
/* every photo, flat, with its case index (ci) and position in the case (i) */
export const PHOTOS = CASES.flatMap((c, ci) => c.photos.map((p, i) => ({ ...p, ci, i, caseT: c.t })));
export const SIZES = [480, 960, 1600];
export const src = (p, size = 960) => asset(`${p.src}-${size}.webp`);
export const srcSet = p => SIZES.map(s => `${asset(`${p.src}-${s}.webp`)} ${s}w`).join(', ');
export const photoById = id => PHOTOS.find(p => p.id === id);
export const WALL = src(CASES[0].photos[1] || CASES[0].photos[0], 960);
/* the iPhone home-screen wallpaper: Apartment No. 5, IMG_0429 */
export const WALL_PHONE = src(photoById('apartment-no-5-06') || CASES[0].photos[0], 960);
