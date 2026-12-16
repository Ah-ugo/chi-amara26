# CHI-AMARA26

Wedding site for Chinedu & Amarachi. Client (React + Vite) + Express server + MongoDB Atlas.

## Structure

- `client/` — Vite + React frontend (deployed to Vercel)
- `server/` — Express API + MongoDB Atlas (deploy separately: Railway, Render, Fly.io, etc.)

## Deploy to Vercel (client)

1. Push this repo to GitHub.
2. Import the repo in Vercel.
3. Framework preset: Vite.
4. Build command: `cd client && npm install && npm run build`
5. Output directory: `client/dist`
6. Add project env var `VITE_API_URL` = your deployed Express server URL (`https://chiamara-be.vercel.app`). The client code already defaults to this URL in production builds when the variable is unset.

## Deploy the Express server

1. Deploy `server/` to Railway / Render / Fly.io.
2. Add env vars (see `server/.env`):
   - `PORT`, `PUBLIC_URL`, `ADMIN_PASSWORD`, `TOKEN_SECRET`
   - `MONGO_URL`, `MONGO_DB`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `DEFAULT_PHOTO_LIMIT`, `AUTO_APPROVE_CAMERA`, `AUTO_APPROVE_GALLERY`
   - `GALLERY_PASSCODE` (optional)
3. The server auto-seeds a default "Guest" on first start.

## Local dev

```bash
# server
cd server && npm install && npm run dev   # :4000

# client
cd client && npm install && npm run dev   # :5173, proxies /api to :4000
```

Drop your wedding song at `client/public/music/wedding-song.mp3` for audio.
