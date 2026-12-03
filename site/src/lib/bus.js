/* loader progress + the intro lock, shared between the intro and the 3D stage */
const ls = { progress: new Set(), ready: new Set() };
export const bus = {
  locked: true, // true while the intro still owns the page (clicks on the room are ignored)
  progress: 0, ready: false,
  on(ev, f) { ls[ev].add(f); if (ev === 'ready' && bus.ready) f(); return () => ls[ev].delete(f); },
  emit(ev, v) { if (ev === 'progress') bus.progress = v; if (ev === 'ready') bus.ready = true; ls[ev].forEach(f => f(v)); }
};
