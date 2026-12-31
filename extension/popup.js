const $ = s => document.querySelector(s),
  HEX = { yellow: '#ffd83d', pink: '#ff8db8', blue: '#6fbcff', green: '#84d66a', orange: '#ffa94d' };
async function draw() {
  const {
    conn,
    queue = [],
    refused = [],
    error,
    paused = [],
  } = await chrome.storage.local.get(['conn', 'queue', 'refused', 'error', 'paused']);
  $('#connect').hidden = !!conn;
  $('#off').hidden = !conn;
  $('#status').textContent =
    error && conn
      ? error
      : conn
        ? 'Connected. Select text on any page to save it.'
        : 'Highlights are kept in this browser until you connect. In Gloss, open Settings and create an extension code.';
  $('#status').className = error && conn ? 'err' : '';
  $('#queue').textContent = [
    queue.length ? `${queue.length} waiting to sync` : '',
    refused.length ? `${refused.length} could not be saved` : '',
  ]
    .filter(Boolean)
    .join(', ');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const page = tab && (await chrome.tabs.sendMessage(tab.id, { type: 'page' }, { frameId: 0 }).catch(() => null));
  $('#marks').replaceChildren(
    ...(page?.marks || []).map(m => {
      const b = document.createElement('button'),
        s = document.createElement('span');
      s.textContent = m.text;
      s.dir = 'auto';
      s.style.setProperty('--c', HEX[m.color]);
      b.append(s);
      b.onclick = () => {
        chrome.tabs.sendMessage(tab.id, { type: 'jump', text: m.text });
      };
      return b;
    }),
  );
  $('#pausebox').hidden = !page;
  if (page) {
    $('#pausebox span').textContent = `Don’t show the bar on ${page.host}`;
    $('#pause').checked = paused.includes(page.host);
    $('#pause').onchange = e =>
      chrome.storage.local
        .set({ paused: e.target.checked ? [...paused, page.host] : paused.filter(h => h !== page.host) })
        .then(draw);
  }
}
$('#connect').onsubmit = async e => {
  e.preventDefault();
  const bad = $('#bad');
  bad.hidden = true;
  try {
    const c = JSON.parse(
      atob(
        $('#code')
          .value.trim()
          .replace(/^gloss_/, ''),
      ),
    );
    if (!/^https?:\/\//.test(c.u) || !c.k || !c.c) throw 0;
    await chrome.storage.local.set({ conn: c, error: '' });
  } catch {
    bad.hidden = false;
    bad.textContent = 'That code is incomplete. Copy it again from Gloss > Settings.';
    return;
  }
  await chrome.runtime.sendMessage({ type: 'retry' });
  draw();
};
$('#kindle').onclick = () => chrome.tabs.create({ url: 'https://read.amazon.com/notebook' });
$('#off').onclick = () => chrome.storage.local.remove('conn').then(draw);
chrome.runtime.sendMessage({ type: 'flush' }).then(draw);
draw();
