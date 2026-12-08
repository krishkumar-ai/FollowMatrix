# FOLLOWMATRIX

See who doesn't follow you back **and** who you don't follow back on Instagram — visualized as a fast 3D galaxy (React Three Fiber). No Instagram password ever touches this app — the Chrome extension reads your *already-logged-in* `instagram.com` session in your browser and uploads only follower/following lists using your private sync token.

## Features
- **Doesn't follow you back** vs **Who you don't follow back** vs **Mutuals**
- **Private per-browser sessions** (`fm_uid` cookie + sync token restore) so public visitors only see their own data
- **Fast 3D Galaxy** (`THREE.InstancedMesh` single draw call, color-coded nodes with hover inspection)
- **Downloadable Extension** served from `/followmatrix-extension.zip`

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Set up Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the SQL editor and run `schema.sql` from this repo.
3. Copy `.env.local.example` to `.env.local` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

### 3. Start the server
```bash
npm run dev
```
Open `http://localhost:3000`.

### 4. Use the Extension
1. Click **Generate sync token** on the home page.
2. Load `extension/` (or unzip `public/followmatrix-extension.zip`) in `chrome://extensions` with Developer mode enabled.
3. Click the extension icon → paste the sync endpoint (`http://localhost:3000/api/sync` or your live URL) and your token → **Save**.
4. Open `instagram.com`, click **Sync to FOLLOWMATRIX**, then open `/dashboard`.

## Deploy Publicly (Vercel)
1. Push this repo to GitHub.
2. Import the repo in [Vercel](https://vercel.com/new).
3. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Project Settings → Environment Variables.
4. Deploy — anyone can now download the extension `.zip` from your live home page and sync privately.
