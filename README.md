# Up and Add 'em

> A math game that starts normal and goes completely off the rails.

5 zones. 3 difficulty levels. 1 voice that yells "Add 'em up!" when you hit a 5 streak.

---

## Local Development

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`

---

## Deploy

### Option A — Vercel (recommended)

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repo
3. Vercel auto-detects Vite. Hit **Deploy**.
4. Done — you get a `yourapp.vercel.app` URL.

No config changes needed. `vite.config.js` is already set for Vercel.

---

### Option B — Netlify Drop (no account, 2 min)

```bash
npm run build
```

Then drag the `dist/` folder onto [netlify.com/drop](https://netlify.com/drop).

---

### Option C — GitHub Pages

1. Edit `vite.config.js` — set `GITHUB_PAGES_REPO_NAME` to your repo name:
   ```js
   const GITHUB_PAGES_REPO_NAME = 'up-and-add-em'
   ```

2. Deploy:
   ```bash
   npm run deploy
   ```

3. In your GitHub repo settings → Pages → set source to `gh-pages` branch.

Your game will be live at `https://yourusername.github.io/up-and-add-em/`

---

## Stack

- React 18
- Vite 5
- Web Audio API (all sound synthesized — no audio files)
- Web Speech API (streak voice callout)
- localStorage (high score persistence)

Zero runtime dependencies beyond React.
