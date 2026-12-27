import QRCode from 'qrcode';

let cache = { token: null, expires: 0 };

export class ApiError extends Error {
  constructor(status, message, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function getToken() {
  if (cache.token && Date.now() < cache.expires) return cache.token;
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) throw new ApiError(500, 'Spotify credentials are not configured');
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new ApiError(502, `Spotify authentication failed (${res.status})`);
  const data = await res.json();
  cache = { token: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return cache.token;
}

export async function spotify(path) {
  const res = await fetch('https://api.spotify.com/v1' + path, {
    headers: { Authorization: `Bearer ${await getToken()}` },
  });
  if (res.ok) return res.json();
  if (res.status === 401) cache = { token: null, expires: 0 };
  const body = await res.json().catch(() => ({}));
  const status = [400, 404, 429].includes(res.status) ? res.status : 502;
  throw new ApiError(status, body.error?.message || `Spotify error ${res.status}`, res.headers.get('retry-after'));
}

export async function formatTrack(t) {
  const url = t.external_urls?.spotify ?? `https://open.spotify.com/track/${t.id}`;
  const uri = `spotify:track:${t.id}`;
  return {
    id: t.id,
    title: t.name,
    artists: t.artists.map((a) => ({ id: a.id, name: a.name, url: a.external_urls?.spotify })),
    album: {
      id: t.album?.id,
      name: t.album?.name,
      type: t.album?.album_type,
      releaseDate: t.album?.release_date,
      totalTracks: t.album?.total_tracks,
    },
    durationMs: t.duration_ms,
    trackNumber: t.track_number,
    discNumber: t.disc_number,
    explicit: t.explicit,
    isrc: t.external_ids?.isrc ?? null,
    url,
    uri,
    image: t.album?.images?.[0]?.url ?? null,
    images: t.album?.images ?? [],
    barcode: {
      // Spotify Code: scan with the camera inside the Spotify app
      spotifyCode: `https://scannables.scdn.co/uri/plain/png/FFFFFF/black/640/${uri}`,
      // QR code: scan with any phone camera
      qr: await QRCode.toDataURL(url, { width: 320, margin: 2 }),
    },
    raw: t,
  };
}

export function handler(fn) {
  return async (req, res) => {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Use GET' });
    try {
      res.status(200).json(await fn(req.query));
    } catch (e) {
      if (e.retryAfter) res.setHeader('Retry-After', e.retryAfter);
      if (!(e instanceof ApiError)) console.error(e);
      res.status(e.status || 500).json({ error: e instanceof ApiError ? e.message : 'Internal error' });
    }
  };
}
