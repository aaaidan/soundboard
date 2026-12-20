# Soundboard

Minimal offline-capable iOS soundboard PWA: React + TypeScript + Vite, deployed
as static files to surge.sh (soundboard.surge.sh).

## Conventions

- Prettier (4 spaces, double quotes, semicolons, 80 cols) and ESLint; run
  `npm run format` and `npm run lint`.
- Keep it minimal: no features beyond what is asked. Comments only where the
  code can't speak for itself; terse JSDoc on important functions.
- No test framework yet. Add one (probably jest) only when tests become
  sensible.

## Commands

- `npm run dev`: dev server (localhost only).
- `npm run dev:lan`: dev server bound only to the Wi-Fi (`en0`) address, for
  testing on a phone at `http://[host].local:[port]`. Opt-in on purpose; never
  bind to all interfaces. NB: Service workers don't register over plain http.
- `npm run build`: typecheck and build to `dist/`.
- `npm run deploy`: build and `surge dist publish` (domain comes from
  `public/CNAME`).
- `npm run encode-sounds`: encode `sounds/*.wav` to `src/sounds/*.m4a`, trimming
  leading silence and normalising loudness.

## Structure

- `src/Soundboard.ts`: framework-free audio model (AudioContext, decoding,
  one sound at a time). React reads it via `useSyncExternalStore`.
- `src/App.tsx`, `src/Splash.tsx`: UI. The splash exists because iOS only
  starts audio from a completed tap; `Soundboard.start()` must be called from
  a click handler. The board returns to the splash if the context stops
  running (e.g. iOS interruption).
- `src/sounds.ts`: the list of sounds (label, colour, imported file).

## Sounds

Source WAVs live in `sounds/`. Encoded m4a files in `src/sounds/` are
generated but committed, so builds don't need ffmpeg. Re-run
`npm run encode-sounds` after changing a WAV, and commit both. Keep the
encoded total small: everything is precached and Workbox skips files over
2 MiB.

## PWA

`vite-plugin-pwa` generates `sw.js` and `manifest.json` (config in
`vite.config.ts`, precaching `html,js,css,png,m4a`). Icons in `public/` come
from `scripts/generate-icons.mjs` and are placeholders. In a browser that has
the service worker installed, any URL (including `/sw.js`) shows the app;
use `curl` or a shift-reload to see the real file.
