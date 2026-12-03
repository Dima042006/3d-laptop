/* the room/phone ⇄ desktop hand-over lives in <Stage>; the desktop only needs to call standUp() */
export const stage = { state: 'loading', standUp: () => {}, sitDown: () => {} };
