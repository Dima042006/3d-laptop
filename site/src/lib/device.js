/* Phones and tablets (no hover, coarse pointer) get the iPhone version: a lone 3D phone instead of the room,
   and an iOS-style home screen instead of the mac. Everything else gets the room and the laptop. */
export const TOUCH = typeof window !== 'undefined' && matchMedia('(hover: none) and (pointer: coarse)').matches;
export const RM = typeof window !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
export const isMobileLayout = () => innerWidth <= 640;
export const asset = p => import.meta.env.BASE_URL + p;
