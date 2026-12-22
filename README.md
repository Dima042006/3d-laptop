# anastasia — photographer

- `index.html` (корінь) — головна сторінка: класичний сайт зі скролом у 3D-кімнату. Фото лежать у `classic/`, 3D-моделі беруться з `v2/models/`.
- `v2/` — новий сайт на React + Vite (варіанти `?v=pilot`, `?v=pilot3d` та інші).
- `site/` — код нового сайту; `site/tools/build_classic.py` збирає головну сторінку з оригінального файлу `site/tools/classic_src.html`.
- `anastasia-photographer (7).html` — старе посилання, тепер просто веде на головну.

Після змін у коді: `cd site && npm install && npm run build` — збере і `v2/`, і головну сторінку; потім commit і push.
