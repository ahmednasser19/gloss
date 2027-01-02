import { parseConnection } from './connection';
import { createElement } from './dom';
import { askBackground, askPage } from './messages';
import { type KindleSync, readStored, writeStored } from './storage';
import { COLOR_HEX, type Mark } from './types';

const KINDLE_NOTEBOOK = 'https://read.amazon.com/notebook';

function find<T extends HTMLElement>(id: string) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`popup.html has no #${id}`);
  return element as T;
}

async function draw() {
  const { conn, queue, refused, error, paused, kindleSync } = await readStored();
  const problem = conn ? error : '';
  find('connect').hidden = Boolean(conn);
  find('disconnect').hidden = !conn;
  find('status').className = problem ? 'error' : '';
  find('status').textContent =
    problem ||
    (conn
      ? 'Connected. Select text on any page to save it.'
      : 'Highlights are kept in this browser until you connect. In Gloss, open Settings and create an extension code.');
  find('queue').textContent = [
    queue.length && `${queue.length} waiting to sync`,
    refused.length && `${refused.length} could not be saved`,
  ]
    .filter(Boolean)
    .join(', ');
  drawKindle(conn && kindleSync);
  await drawPage(paused);
}

function drawKindle(sync?: KindleSync) {
  find('kindle').textContent = sync ? 'Sync Kindle now' : 'Import Kindle highlights';
  find('kindle-status').className = sync?.error ? 'error' : '';
  find('kindle-status').textContent = !sync
    ? ''
    : sync.error
      ? 'Kindle could not sync. Press the button and sign in to Amazon.'
      : `Kindle syncs every day. Last time: ${new Date(sync.doneAt).toLocaleDateString()}`;
}

// The part about the page in the current tab.
async function drawPage(paused: string[]) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const tabId = tab?.id;
  const page = tabId === undefined ? null : await askPage(tabId, 'page', {}).catch(() => null);
  find('pause-row').hidden = !page;
  if (tabId === undefined || !page) return find('marks').replaceChildren();

  find('marks').replaceChildren(...page.marks.map(mark => markButton(mark, tabId)));
  find('pause-label').textContent = `Don’t show the bar on ${page.host}`;
  const pause = find<HTMLInputElement>('pause');
  pause.checked = paused.includes(page.host);
  pause.onchange = async () => {
    const others = paused.filter(host => host !== page.host);
    await writeStored({ paused: pause.checked ? [...others, page.host] : others });
    await askPage(tabId, 'refresh', {}).catch(() => {});
    draw();
  };
}

function markButton(mark: Mark, tabId: number) {
  const text = createElement('span', { dir: 'auto' }, mark.text);
  text.style.setProperty('--color', COLOR_HEX[mark.color]);
  const jump = () => askPage(tabId, 'jump', { text: mark.text }).catch(() => {});
  return createElement('button', { onclick: jump }, text);
}

async function openKindle() {
  const { kindleSync } = await readStored();
  // The first time, the page explains itself and waits for you.
  const url = kindleSync ? `${kindleSync.site}/notebook#gloss-sync` : KINDLE_NOTEBOOK;
  chrome.tabs.create({ url });
}

find('connect').addEventListener('submit', async event => {
  event.preventDefault();
  const conn = parseConnection(find<HTMLInputElement>('code').value);
  find('code-error').hidden = conn !== null;
  if (!conn) return;
  await writeStored({ conn, error: '' });
  await askBackground('retry', {});
  draw();
});
find('kindle').addEventListener('click', () => openKindle());
find('disconnect').addEventListener('click', async () => {
  await chrome.storage.local.remove('conn');
  draw();
});

draw();
askBackground('flush', {}).then(draw);
