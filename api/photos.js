// GET /api/photos?listingKey=W1234567 → { photos: [{ url, large, thumb, tiny }] }, best photo first.

import { getPhotos, isKey } from '../lib/trreb.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { listingKey } = req.query;
  if (!isKey(listingKey)) return res.status(400).json({ error: 'A valid listingKey is required' });
  try {
    const photos = await getPhotos(listingKey);
    return res.status(200).json({ listingKey, photos, total: photos.length });
  } catch {
    return res.status(502).json({ error: 'Photos are unavailable right now' });
  }
}
