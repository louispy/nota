# Nota

Offline-first PWA for small-business stock, orders, invoicing, and receipt printing.

- 100% client-side. Data lives in your browser (IndexedDB via Dexie).
- Mobile-first, installable to home screen on Android & iOS.
- Bluetooth thermal receipt printing (Android Web Bluetooth direct; iOS via Share → printer app).
- A4 invoice printing via the browser print dialog.
- Deploys static to GitHub Pages.

## Develop

```bash
nvm use            # Node 24 LTS
npm install
npm run dev        # http://localhost:5173
```

## Build

```bash
npm run build      # outputs to dist/, plus copies index.html -> 404.html
npm run preview    # serve the production build locally
```

The dev server uses `base: '/'`. The production build uses `base: '/nota/'` to match GitHub Pages at `https://<user>.github.io/nota/`. Override with `VITE_BASE=/foo/ npm run build`.

## Deploy to GitHub Pages

1. Create a GitHub repo (any name; CI matches `base` to the repo name automatically).
2. Push `main`.
3. Repo → Settings → Pages → **Source: GitHub Actions**.
4. The workflow at `.github/workflows/deploy.yml` builds and publishes on every push to `main`.
