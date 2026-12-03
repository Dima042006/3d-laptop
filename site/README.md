# anastasia — photographer (React + Vite)

## Запуск локально
```
npm install
npm run dev        # http://localhost:5173
npm run build      # готовий сайт у папці dist/
```

## Деплой на GitHub Pages
1. Створи репозиторій на GitHub і залий у нього вміст цієї папки (без node_modules).
2. Settings → Pages → Source: **GitHub Actions**.
3. Кожен push у гілку `main` сам збирає і публікує сайт (.github/workflows/deploy.yml).
   Адреса: `https://<username>.github.io/<repo>/`

## Де що лежить
- `src/data/cases.js` — назви, тип, рік і тексти кейсів.
- `public/photos/<кейс>/NN-480|960|1600.webp` — оптимізовані фото.
- `tools/photos.py` — скрипт, що перекодовує нові фото у webp (потрібен Python + Pillow).
- `src/apps/Mail.jsx` — `FORM_ENDPOINT`: встав адресу Formspree, щоб листи йшли з форми (інакше відкривається пошта).
- `src/intro/` — інтро, `src/three/` — 3D (кімната на десктопі, iPhone на телефоні/планшеті), `src/os/` і `src/apps/` — macOS / iOS інтерфейс.
