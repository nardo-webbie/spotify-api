import { spotify, formatTrack, handler, ApiError } from '../lib/spotify.js';

// Everything for one track, including the full album and artist objects
export default handler(async ({ id }) => {
  if (!/^[A-Za-z0-9]{22}$/.test(id ?? '')) throw new ApiError(400, 'Provide a valid ?id=');
  const track = await spotify(`/tracks/${id}?market=NL`);
  const [albumDetails, ...artistDetails] = await Promise.all([
    spotify(`/albums/${track.album.id}?market=NL`),
    ...track.artists.map((a) => spotify(`/artists/${a.id}`)),
  ]);
  return { ...(await formatTrack(track)), albumDetails, artistDetails };
});
