// Sends a lead to Anirudha's Google Sheet, which also emails him. True only when the sheet says it is saved.
// Needs LEADS_SHEET_URL (the Google Apps Script web app address, keep private).

export const text = (v, max) => String(v ?? '').trim().slice(0, max);
export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export async function saveLead(lead, from) {
  const url = process.env.LEADS_SHEET_URL;
  if (!url) { console.error(`[${from}] LEADS_SHEET_URL is not set`); return false; }
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead), signal: AbortSignal.timeout(12000) });
    // Google answers 200 even for its own error pages, so only trust our script's reply
    const reply = await r.json().catch(() => null);
    if (r.ok && reply?.saved === true) return true;
    console.error(`[${from}] Google Sheet did not confirm the save. Status:`, r.status);
  } catch (err) { console.error(`[${from}] Google Sheet error:`, err.name); }
  return false;
}
