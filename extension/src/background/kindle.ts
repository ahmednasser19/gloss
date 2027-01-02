import { changeStored, readSettled } from '../storage';

// Reads the Kindle notebook once a day, after you have imported it by hand once.

const ALARM = 'kindle';
const DAY = 24 * 60 * 60 * 1000;

// Looks every hour, because the browser is not always open at the same time of day.
export function checkKindleHourly() {
  chrome.alarms.create(ALARM, { delayInMinutes: 1, periodInMinutes: 60 });
  chrome.alarms.onAlarm.addListener(({ name }) => {
    if (name === ALARM) syncKindleDaily();
  });
}

export async function syncKindleDaily() {
  const { conn, kindleSync } = await readSettled();
  if (!conn || !kindleSync || !navigator.onLine) return;
  if (Date.now() - kindleSync.triedAt < DAY) return;

  await changeStored(() => ({ kindleSync: { ...kindleSync, triedAt: Date.now() } }));
  await closePage(); // one from yesterday may have got stuck
  await chrome.offscreen.createDocument({
    url: `kindleDaily.html?site=${encodeURIComponent(kindleSync.site)}`,
    reasons: [chrome.offscreen.Reason.DOM_PARSER],
    justification: 'Reads the pages of your Kindle notebook.',
  });
}

const closePage = () => chrome.offscreen.closeDocument().catch(() => {}); // none was open

// site: the Kindle site you imported from by hand, or undefined after a daily run.
export async function finishKindleSync(error: string, site?: string) {
  const now = Date.now();
  await changeStored(({ kindleSync }) => {
    const known = site ?? kindleSync?.site;
    if (!known) return {};
    const doneAt = error ? (kindleSync?.doneAt ?? 0) : now;
    return { kindleSync: { site: known, triedAt: now, doneAt, error } };
  });
  if (!site) await closePage();
}
