# Spotify track API (Vercel)

## Setup
1. Create an app at https://developer.spotify.com/dashboard (Web API). Development mode requires Spotify Premium.
2. Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` as Vercel environment variables.
3. Deploy: `npm install && npx vercel --prod` (local: copy `.env.example` to `.env.local`, then `npx vercel dev`).

## Endpoints
- `GET /api/search?artist=Golden Earring&title=Radar Love&limit=10&offset=0&market=NL`
- `GET /api/track?id=<spotify track id>` - track plus full album and artist objects

`barcode.spotifyCode` is scanned in the Spotify app. `barcode.qr` works with any camera.
The Spotify Code image service is not part of the documented Web API, so it could change.
The API is public once deployed: add an API key check if others should not use your quota.
