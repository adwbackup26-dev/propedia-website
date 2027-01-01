// Saves a website lead in two places at once: InstantFlow (his CRM) and the Google Sheet, which also emails him.
// The visitor is told it worked when at least one of them has it, so one service being down never loses a lead.
// Needs LEADS_SHEET_URL (the Google Apps Script web app address, keep private) and FIREBASE_SERVICE_KEY (see lib/crm.js).

// A visit request carries income and credit answers. Those go to InstantFlow only, never to the sheet.
import { crmReady, saveToCrm } from './crm.js';

export const text = (v, max) => String(v ?? '').trim().slice(0, max);
export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export async function saveLead(lead, from) {
  const { visit, ...open } = lead;
  const crm = crmReady() ? saveToCrm(lead).catch(err => { console.error(`[${from}] InstantFlow did not save the lead:`, err.message); return false; }) : false;
  const both = await Promise.all([crm, saveToSheet(open, from)]);
  return both.some(Boolean);
}

async function saveToSheet(lead, from) {
  const url = process.env.LEADS_SHEET_URL;
  if (!url) { console.error(`[${from}] LEADS_SHEET_URL is not set`); return false; }
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...lead, address: text(lead.address, 1800) }), signal: AbortSignal.timeout(12000) });
    // Google answers 200 even for its own error pages, so only trust our script's reply
    const reply = await r.json().catch(() => null);
    if (r.ok && reply?.saved === true) return true;
    console.error(`[${from}] Google Sheet did not confirm the save. Status:`, r.status);
  } catch (err) { console.error(`[${from}] Google Sheet error:`, err.name); }
  return false;
}
