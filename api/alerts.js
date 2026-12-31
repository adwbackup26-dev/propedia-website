// The morning alert emails. Private: only Vercel's scheduler can start it (see "schedules" in vercel.json).
import { handleSchedule } from '@vercel/schedules';
import { sendAlerts } from '../lib/alerts.js';

export const POST = handleSchedule(async () => { console.log('[alerts]', JSON.stringify(await sendAlerts())); });
