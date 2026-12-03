/* SVG icon strings (rendered with <Svg html={...}/>) */
export const SV = (d, vb = 20) => `<svg class="i" viewBox="0 0 ${vb} ${vb}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICO = {
  c: '<svg viewBox="0 0 8 8"><path d="M1.6 1.6l4.8 4.8M6.4 1.6l-4.8 4.8"/></svg>',
  m: '<svg viewBox="0 0 8 8"><path d="M1.2 4h5.6"/></svg>',
  x: '<svg viewBox="0 0 8 8"><path d="M1.5 1.5h3.6L1.5 5.1zM6.5 6.5H2.9L6.5 2.9z" fill="rgba(0,0,0,.6)" stroke="none"/></svg>',
  back: SV('<path d="M12.2 4.2 6.6 10l5.6 5.8"/>'),
  fwd: SV('<path d="M7.8 4.2 13.4 10l-5.6 5.8"/>'),
  grid: SV('<rect x="3.3" y="3.3" width="5.6" height="5.6" rx="1.3"/><rect x="11.1" y="3.3" width="5.6" height="5.6" rx="1.3"/><rect x="3.3" y="11.1" width="5.6" height="5.6" rx="1.3"/><rect x="11.1" y="11.1" width="5.6" height="5.6" rx="1.3"/>'),
  list: SV('<path d="M7.5 5.5h9M7.5 10h9M7.5 14.5h9"/><circle cx="4" cy="5.5" r=".9" fill="currentColor" stroke="none"/><circle cx="4" cy="10" r=".9" fill="currentColor" stroke="none"/><circle cx="4" cy="14.5" r=".9" fill="currentColor" stroke="none"/>'),
  dn: '<svg class="dn" viewBox="0 0 8 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1.6 2.9 4 5.3l2.4-2.4"/></svg>',
  more: SV('<circle cx="10" cy="10" r="7.2"/><circle cx="6.6" cy="10" r=".95" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r=".95" fill="currentColor" stroke="none"/><circle cx="13.4" cy="10" r=".95" fill="currentColor" stroke="none"/>'),
  share: SV('<path d="M10 2.6v10M6.6 5.8 10 2.6l3.4 3.2"/><path d="M7 8.4H5.4a1.4 1.4 0 0 0-1.4 1.4v6.2a1.4 1.4 0 0 0 1.4 1.4h9.2a1.4 1.4 0 0 0 1.4-1.4V9.8a1.4 1.4 0 0 0-1.4-1.4H13"/>'),
  tag: SV('<path d="M3.3 4.7v4.1c0 .5.2.9.5 1.2l6.3 6.3c.6.6 1.5.6 2.1 0l4-4c.6-.6.6-1.5 0-2.1L9.9 3.9c-.3-.3-.7-.5-1.2-.5H4.7c-.8 0-1.4.6-1.4 1.3Z"/><circle cx="6.6" cy="6.7" r="1.1"/>'),
  search: SV('<circle cx="8.6" cy="8.6" r="5.4"/><path d="m12.6 12.6 4.4 4.4"/>'),
  info: SV('<circle cx="10" cy="10" r="7.2"/><path d="M10 9v5M10 6.2v.1"/>'),
  zoomin: SV('<circle cx="8.6" cy="8.6" r="5.4"/><path d="m12.6 12.6 4.4 4.4M6.4 8.6h4.4M8.6 6.4v4.4"/>'),
  compose: SV('<path d="M9.3 3.6H5a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 5 16.6h10a1.5 1.5 0 0 0 1.5-1.5v-4.3"/><path d="m14.8 3 2.2 2.2-6.7 6.7-2.9.7.7-2.9Z"/>'),
  folder: SV('<path d="M2.3 4.6c0-.9.7-1.6 1.6-1.6h2.9c.4 0 .8.2 1.1.5l1 1.1h5.2c.9 0 1.6.7 1.6 1.6v6.2c0 .9-.7 1.6-1.6 1.6H3.9c-.9 0-1.6-.7-1.6-1.6Z"/><path d="M2.3 6.6h13.4"/>', 18),
  clock: SV('<circle cx="9" cy="9" r="6.6"/><path d="M9 5v4.2l2.7 1.7"/>', 18),
  doc: SV('<path d="M4.4 2.6h5.8l3.4 3.4v9.4c0 .5-.4 1-1 1H4.4c-.5 0-1-.4-1-1V3.6c0-.6.5-1 1-1Z"/><path d="M10 2.8v3.4h3.4"/>', 18),
  mail: SV('<rect x="2.2" y="4" width="13.6" height="10" rx="1.6"/><path d="m2.8 5 6.2 4.6L15.2 5"/>', 18),
  cam: SV('<rect x="2.5" y="2.5" width="13" height="13" rx="3.8"/><circle cx="9" cy="9" r="3"/><circle cx="12.9" cy="5.1" r=".5" fill="currentColor"/>', 18)
};
Object.assign(ICO, {
  send: SV('<path d="M3 9.4 16.6 3.2 11.7 16.8 9.3 11Z"/><path d="m9.3 11 7.1-7.6"/>'),
  clip: SV('<path d="m15.6 9.6-5.9 5.9a3.6 3.6 0 0 1-5.1-5.1l6.4-6.4a2.4 2.4 0 0 1 3.4 3.4l-6.3 6.3a1.2 1.2 0 0 1-1.7-1.7l5.6-5.6"/>'),
  aa: SV('<path d="M2.8 15.5 6.6 5l3.8 10.5M4.2 12h4.8"/><path d="M12.4 10.4a2.3 2.3 0 0 1 4.2 1.3v3.8M16.6 13.2c-3.4 0-4.4.7-4.4 1.6 0 .7.6 1.1 1.4 1.1 1.6 0 3-1.2 3-2.7"/>'),
  calc: SV('<rect x="3.5" y="2.5" width="11" height="13" rx="2"/><path d="M6 5.5h6M6.2 9h.1M9 9h.1M11.8 9h.1M6.2 12h.1M9 12h.1M11.8 12h.1"/>', 18),
  photos: SV('<rect x="2.6" y="3.6" width="12.8" height="10.8" rx="2"/><path d="m3.4 12.6 3.6-3.8 2.6 2.6 1.8-1.8 3.2 3.2"/><circle cx="11.6" cy="6.9" r="1.1"/>', 18)
});
export const FOLDER_BACK = '<svg viewBox="0 0 56 46" aria-hidden="true"><path d="M2 7.5A3 3 0 0 1 5 4.5h13.4a3 3 0 0 1 2.1.9l3 3H51a3 3 0 0 1 3 3V41a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" fill="#4aa3ef"/></svg>';
export const FOLDER_FRONT = '<svg viewBox="0 0 56 46" aria-hidden="true"><path d="M2 16a3 3 0 0 1 3-3h46a3 3 0 0 1 3 3v25a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" fill="#7cc4ff" fill-opacity=".94"/><path d="M2 16a3 3 0 0 1 3-3h46a3 3 0 0 1 3 3" fill="none" stroke="#fff" stroke-opacity=".5"/></svg>';
export const TXT_IC = '<span class="txt-ic"><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M4 1.5h22L38 13.5V45a1.5 1.5 0 0 1-1.5 1.5h-32A1.5 1.5 0 0 1 3 45V3A1.5 1.5 0 0 1 4 1.5Z" fill="#fff" stroke="#c4c4c8"/><path d="M26 1.5v12h12" fill="#ededf0" stroke="#c4c4c8"/><path d="M9 20h22M9 25h22M9 30h22M9 35h13" stroke="#b2b2b8" stroke-width="1.6"/></svg></span>';
export const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
export const PI = {
  play: '<svg viewBox="0 0 20 20"><path d="M6 3.8v12.4L16.2 10Z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 20 20"><rect x="5" y="4" width="3.4" height="12" rx="1" fill="currentColor"/><rect x="11.6" y="4" width="3.4" height="12" rx="1" fill="currentColor"/></svg>',
  prev: '<svg viewBox="0 0 20 20"><path d="M10 10 18 4.5v11Z M2 10l8-5.5v11Z" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 20 20"><path d="M10 10 2 4.5v11Z M18 10l-8-5.5v11Z" fill="currentColor"/></svg>'
};
export const DR_TOOLS = [
  ['move', 'Move', '<path d="M10 2.5v15M2.5 10h15M8 4.6 10 2.5l2 2.1M8 15.4l2 2.1 2-2.1M4.6 8 2.5 10l2.1 2M15.4 8l2.1 2-2.1 2"/>'],
  ['marq', 'Marquee', '<rect x="3.5" y="4.5" width="13" height="11" stroke-dasharray="2.2 2"/>'],
  ['lasso', 'Lasso', '<path d="M7.2 13.6C5 13 3.5 11.3 3.5 9.2 3.5 6.3 6.4 4 10 4s6.5 2.3 6.5 5.2-2.9 5.2-6.5 5.2"/><path d="M7.2 13.6c-1.3.7-1.7 2.2-.6 3.2"/>'],
  ['crop', 'Crop', '<path d="M5.5 2.5v12h12M2.5 5.5h12v12"/>'],
  ['drop', 'Eyedropper', '<path d="m11.6 5.4 3 3M3.8 16.2l.8-3 6.6-6.6 2.2 2.2-6.6 6.6Z"/><path d="m12.8 4.2 1.2-1.2a1.5 1.5 0 0 1 2.1 2.1l-1.2 1.2"/>'],
  ['brush', 'Brush', '<path d="M16.6 3.4 9.4 10.9l-1.9-.4.4-1.9 7.4-7.2Z"/><path d="M7 11.4c-2 0-3 1.4-3 3.3 0 .8-.6 1.5-1.4 1.7 3.6 1 6.6-.5 6.4-3.4Z"/>'],
  ['erase', 'Eraser', '<path d="m8.4 16.5-5-5 7.6-7.6 5 5-6.5 6.6Z"/><path d="m6 9 5 5M8.4 16.5h8.1"/>'],
  ['type', 'Type', '<path d="M4.5 5.2V3.5h11v1.7M10 3.5v13M7.6 16.5h4.8"/>'],
  ['hand', 'Hand', '<path d="M7 10.6V4.7a1.2 1.2 0 0 1 2.4 0v4.6m0-5.5a1.2 1.2 0 0 1 2.4 0v5.5m0-4.3a1.2 1.2 0 0 1 2.4 0v5.3m0-2.8a1.2 1.2 0 0 1 2.4 0v4c0 3.3-2.5 5.9-5.7 5.9-2 0-3.4-.8-4.5-2.4l-2.5-3.9a1.2 1.2 0 0 1 2-1.3L7 12"/>'],
  ['zoom', 'Zoom', '<circle cx="8.6" cy="8.6" r="5.4"/><path d="m12.6 12.6 4.4 4.4M6.4 8.6h4.4M8.6 6.4v4.4"/>']
];
export const DOCK_SVG = {"calc": "<svg viewBox=\"0 0 32 32\"><rect x=\"7\" y=\"5\" width=\"18\" height=\"6\" rx=\"1.6\" fill=\"#8e8e93\"/><g fill=\"#d4d4d2\"><circle cx=\"9.5\" cy=\"15.5\" r=\"2.3\"/><circle cx=\"16\" cy=\"15.5\" r=\"2.3\"/><circle cx=\"9.5\" cy=\"21.5\" r=\"2.3\"/><circle cx=\"16\" cy=\"21.5\" r=\"2.3\"/><circle cx=\"9.5\" cy=\"27\" r=\"2.3\"/><circle cx=\"16\" cy=\"27\" r=\"2.3\"/></g><g fill=\"#ff9f0a\"><circle cx=\"22.5\" cy=\"15.5\" r=\"2.3\"/><circle cx=\"22.5\" cy=\"21.5\" r=\"2.3\"/><circle cx=\"22.5\" cy=\"27\" r=\"2.3\"/></g></svg>", "cam": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.7\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/><circle cx=\"17\" cy=\"7\" r=\".6\" fill=\"#fff\"/></svg>", "pwr": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M12 3.5v8\"/><path d=\"M7.2 6.6a7 7 0 1 0 9.6 0\"/></svg>", "mark": "<svg viewBox=\"0 0 16 16\" fill=\"currentColor\"><circle cx=\"8\" cy=\"8\" r=\"6.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><circle cx=\"8\" cy=\"8\" r=\"2.6\"/></svg>"};
export const BAR_SVG = {"bat": "<svg viewBox=\"0 0 26 14\" fill=\"none\" stroke=\"currentColor\"><rect x=\".75\" y=\".75\" width=\"21.5\" height=\"12.5\" rx=\"3.6\" stroke-opacity=\".45\" stroke-width=\"1.2\"/><rect x=\"2.5\" y=\"2.5\" width=\"15\" height=\"9\" rx=\"2\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M24 5v4\" stroke-opacity=\".45\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></svg>", "wifi": "<svg viewBox=\"0 0 18 14\" fill=\"currentColor\"><path d=\"M9 2.2c2.7 0 5.2 1 7.1 2.8l1.2-1.3A11.7 11.7 0 0 0 9 .4 11.7 11.7 0 0 0 .7 3.7L1.9 5A10 10 0 0 1 9 2.2Zm0 3.7c1.7 0 3.3.6 4.5 1.7l1.2-1.3A8.4 8.4 0 0 0 9 4.1c-2.2 0-4.2.8-5.7 2.2l1.2 1.3A6.7 6.7 0 0 1 9 5.9Zm0 3.7c.8 0 1.5.3 2 .7L9 12.6 7 10.3c.5-.4 1.2-.7 2-.7Z\"/></svg>", "spot": "<svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\"><circle cx=\"6.8\" cy=\"6.8\" r=\"4.8\"/><path d=\"m10.4 10.4 4 4\"/></svg>", "cc": "<svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\"><rect x=\"1\" y=\"2.5\" width=\"14\" height=\"4.6\" rx=\"2.3\"/><circle cx=\"12.5\" cy=\"4.8\" r=\"1.4\" fill=\"currentColor\"/><rect x=\"1\" y=\"8.9\" width=\"14\" height=\"4.6\" rx=\"2.3\"/><circle cx=\"3.5\" cy=\"11.2\" r=\"1.4\" fill=\"currentColor\"/></svg>"};
export const IOS_STATUS_SVG = "<svg viewBox=\"0 0 18 12\"><rect x=\"0\" y=\"8\" width=\"3\" height=\"4\" rx=\"1\"/><rect x=\"5\" y=\"5.5\" width=\"3\" height=\"6.5\" rx=\"1\"/><rect x=\"10\" y=\"3\" width=\"3\" height=\"9\" rx=\"1\"/><rect x=\"15\" y=\"0\" width=\"3\" height=\"12\" rx=\"1\"/></svg>\n    <svg viewBox=\"0 0 17 12\"><path d=\"M8.5 2.3c2.4 0 4.6.9 6.3 2.5l1.3-1.3A10.6 10.6 0 0 0 8.5.4 10.6 10.6 0 0 0 .9 3.5l1.3 1.3a8.8 8.8 0 0 1 6.3-2.5Zm0 3.6c1.4 0 2.7.5 3.7 1.4l1.3-1.3a7.2 7.2 0 0 0-10 0l1.3 1.3c1-.9 2.3-1.4 3.7-1.4Zm0 3.5c.6 0 1.1.2 1.5.6L8.5 11.5 7 10c.4-.4.9-.6 1.5-.6Z\"/></svg>\n    <svg viewBox=\"0 0 27 13\"><rect x=\".6\" y=\".6\" width=\"22.8\" height=\"11.8\" rx=\"3.6\" fill=\"none\" stroke=\"currentColor\" stroke-opacity=\".4\" stroke-width=\"1.2\"/><rect x=\"2.4\" y=\"2.4\" width=\"17\" height=\"8.2\" rx=\"2\"/><path d=\"M25 4.5v4\" stroke=\"currentColor\" stroke-opacity=\".45\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></svg>";
