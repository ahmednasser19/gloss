// Queue first, send second: a highlight is never lost if you are offline or not connected yet.
const get = async (k, d) => (await chrome.storage.local.get(k))[k] ?? d;
const set = o => chrome.storage.local.set(o);
let lock = Promise.resolve();
const locked = fn => (lock = lock.then(fn, fn));

// The database cannot store null characters or half of a cut emoji.
const tidy = s => (typeof s === 'string' ? s.replace(/\u0000|[\ud800-\udfff]/gu, '') : s);
const tidyItem = it => ({
  ...it,
  text: tidy(it.text),
  ...('note' in it ? { note: tidy(it.note) } : {}),
  source: { ...it.source, title: tidy(it.source?.title), author: tidy(it.source?.author) },
});

async function enqueue(items) {
  await locked(async () => set({ queue: [...(await get('queue', [])), ...items.map(tidyItem)] }));
  return flush();
}

// One send at a time. Anything queued meanwhile is picked up before the send counts as finished.
let sending = null,
  again = false;
function flush() {
  if (sending) {
    again = true;
    return sending;
  }
  return (sending = (async () => {
    try {
      let r;
      do {
        again = false;
        r = await send();
      } while (again && r.ok);
      return r;
    } finally {
      sending = null;
    }
  })());
}

const later = delayInMinutes => chrome.alarms.create('retry', { delayInMinutes });
const dequeue = (n, refused = []) =>
  locked(async () =>
    set({
      queue: (await get('queue', [])).slice(n),
      ...(refused.length ? { refused: [...(await get('refused', [])), ...refused] } : {}),
    }),
  );

async function send() {
  const conn = await get('conn');
  if (!conn) return { ok: false, error: 'not-connected' };
  let size = 200,
    refusals = 0;
  for (;;) {
    const part = (await get('queue', [])).slice(0, size);
    if (!part.length) {
      await set({ error: '' });
      return { ok: true };
    }
    let r;
    try {
      r = await fetch(conn.u + '/rest/v1/rpc/capture', {
        method: 'POST',
        headers: { apikey: conn.k, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_code: conn.c, p_items: part }),
      });
    } catch {
      later(1);
      return { ok: false, error: 'offline' };
    }
    if (r.ok) {
      await dequeue(part.length);
      size = Math.min(200, size * 2);
      refusals = 0;
      continue;
    }
    const j = await r.json().catch(() => ({}));
    // The data itself was refused: narrow it down to the one bad item and set that aside, so the rest get through.
    // Several in a row means the problem is elsewhere, so stop.
    if ([400, 413, 422].includes(r.status) && j.code !== '28000' && refusals < 3) {
      if (part.length > 1) size = Math.ceil(part.length / 2);
      else {
        refusals++;
        await dequeue(1, part);
      }
      continue;
    }
    const error =
      j.code === '28000'
        ? 'This connection was removed. Create a new code in Gloss.'
        : j.message || `Could not save (${r.status})`;
    await set({ error });
    later(5);
    return { ok: false, error };
  }
}

// Try refused items once more after connecting again or updating the extension.
async function retryRefused() {
  await locked(async () => set({ queue: [...(await get('queue', [])), ...(await get('refused', []))], refused: [] }));
  return flush();
}

chrome.alarms.onAlarm.addListener(flush);
chrome.runtime.onStartup.addListener(flush);
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'save', title: 'Save to Gloss', contexts: ['selection'] });
  retryRefused();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'highlight' }, { frameId: 0 }).then(r => {
      if (!r?.ok) throw 0;
    });
  } catch {
    // PDFs and embedded frames: no way to paint there, but the text can still be saved.
    await enqueue([
      {
        live: true,
        text: info.selectionText,
        created_at: Date.now(),
        source: {
          kind: 'article',
          title: tab.title || info.pageUrl,
          url: /^https?:/.test(info.pageUrl) ? info.pageUrl : '',
        },
      },
    ]);
    chrome.action.setBadgeText({ text: '✓', tabId: tab.id });
    chrome.action.setBadgeBackgroundColor({ color: '#2c3fa8' });
    setTimeout(() => chrome.action.setBadgeText({ text: '', tabId: tab.id }).catch(() => {}), 2500);
  }
});
chrome.commands.onCommand.addListener(async (c, tab) => {
  if (c === 'highlight') chrome.tabs.sendMessage(tab.id, { type: 'highlight' }, { frameId: 0 }).catch(() => {});
});

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m.type === 'save') enqueue(m.items).then(reply);
  else if (m.type === 'flush') flush().then(reply);
  else if (m.type === 'retry') retryRefused().then(reply);
  // One place writes page marks, one change at a time, so two tabs cannot overwrite each other.
  else if (m.type === 'mark' || m.type === 'unmark')
    locked(async () => {
      const pages = await get('pages', {}),
        list = pages[m.page] || [],
        i = list.findIndex(x => x.text === m.text);
      if (m.type === 'unmark') pages[m.page] = list.filter(x => x.text !== m.text);
      else if (i < 0) pages[m.page] = [...list, m.mark];
      else pages[m.page] = list.with(i, m.mark);
      if (!pages[m.page].length) delete pages[m.page];
      await set({ pages });
    }).then(() => reply({ ok: true }));
  else return;
  return true;
});
