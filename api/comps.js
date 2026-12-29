// api/comps.js — switched off.
// This endpoint returned sold prices to anyone. Sold (VOW) data must stay behind a
// verified, password-protected login. Do not re-enable it until that login exists.
export default function handler(req, res) {
  return res.status(403).json({ error: 'Sold price data is not available.' });
}
