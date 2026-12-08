# FOLLOWMATRIX Sync Extension

Loads your own Instagram followers/following list from **your own already-logged-in
browser session** — no password is ever entered into this extension or sent anywhere.

## How it works
1. You open instagram.com and log in normally (as you always do).
2. You click the floating "Sync to FOLLOWMATRIX" button injected on the page.
3. The extension calls the same internal endpoints instagram.com's own web app
   uses, with your existing session cookies (`credentials: "include"`).
4. It paginates through your followers and following lists, with a 1.5s delay
   between pages to stay polite and reduce rate-limit / flag risk.
5. It posts both lists to your FOLLOWMATRIX backend, authenticated with a
   sync token you generate from your dashboard (not your Instagram password).
6. Your backend computes who you follow that doesn't follow you back, stores
   a snapshot, and your Next.js/Three.js frontend renders it.

## Install (unpacked, for development)
1. Go to `chrome://extensions`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked" → select this `followmatrix-extension` folder
4. Click the extension icon → paste in:
   - Your sync endpoint, e.g. `https://yourapp.vercel.app/api/sync`
   - A sync token generated from your FOLLOWMATRIX dashboard (`/api/generate-token` — you'll build a small dashboard button that inserts a row into `sync_tokens` and shows the token once)
5. Go to instagram.com, click the pink "Sync to FOLLOWMATRIX" button bottom-right.

## Important caveats
- This uses **undocumented/internal Instagram endpoints**, not the official
  Graph API (which doesn't expose follower lists at all, for anyone — see
  Meta's own docs). That means:
  - It can break if Instagram changes these endpoints.
  - It is not officially sanctioned, so use your own account, keep the delay
    in place, and don't hammer it repeatedly in a short window.
- No password is ever handled by this extension or your backend — only
  your own browser's existing session cookies, read by the browser itself.
