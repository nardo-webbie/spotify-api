import { spotify, formatTrack, handler, ApiError } from '../lib/spotify.js';

const clean = (v) => String(v ?? '').replace(/"/g, '').trim();
const int = (v, def, min, max) => {
  const n = Number.parseInt(v, 10);
  return Number.isNaN(n) ? def : Math.min(max, Math.max(min, n));
};

export default handler(async (query) => {
  const artist = clean(query.artist);
  const title = clean(query.title);
  if (!artist && !title) throw new ApiError(400, 'Provide ?artist= and/or ?title=');

  const q = [title && `track:"${title}"`, artist && `artist:"${artist}"`].filter(Boolean).join(' ');
  const market = /^[A-Za-z]{2}$/.test(query.market) ? query.market.toUpperCase() : 'NL';
  const limit = int(query.limit, 10, 1, 10); // Spotify maximum is 10
  const offset = int(query.offset, 0, 0, 990);

  const data = await spotify(`/search?${new URLSearchParams({ q, type: 'track', market, limit, offset })}`);
  return {
    total: data.tracks.total,
    limit,
    offset,
    results: await Promise.all(data.tracks.items.filter(Boolean).map(formatTrack)),
  };
});
