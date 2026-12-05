# UpSkillr — Client

React 19 + Vite + Tailwind CSS single-page app. See the [root README](../README.md) for the full project overview.

```bash
npm install
cp .env.example .env     # optional – defaults point to http://localhost:5000
npm run dev              # http://localhost:5173
npm run build            # production build in dist/
npm run lint
```

## Design system
- **Type:** Plus Jakarta Sans (headings) + Inter (UI text)
- **Colour:** neutral slate surfaces, a single brand blue, amber accent for ratings/attention, emerald for completion (60-30-10); all text pairs meet WCAG AA
- **Components:** shared primitives live in `src/components/ui.jsx`; tokens in `tailwind.config.js` and `src/index.css`
- **Cover images:** 16:9, recommended 1280 × 720 px (minimum 960 × 540, ≤ 5 MB)
