import { askPage } from '../messages';
import { checkKindleHourly } from './kindle';
import { retryRefused, saveItems, sendQueue } from './queue';
import { listenToRequests } from './requests';

// Scripts inside web pages cannot read the connection code or your other highlights.
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

listenToRequests();
checkKindleHourly();
chrome.alarms.onAlarm.addListener(({ name }) => {
  if (name === 'retry') sendQueue();
});
chrome.runtime.onStartup.addListener(() => void sendQueue());
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'save', title: 'Save to Gloss', contexts: ['selection'] });
  retryRefused();
});

const highlightIn = async (tab?: chrome.tabs.Tab) => {
  if (tab?.id === undefined) return false;
  const answer = await askPage(tab.id, 'highlight', {}).catch(() => null);
  return answer?.ok ?? false;
};

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'highlight') highlightIn(tab);
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (await highlightIn(tab)) return;
  // PDFs and embedded frames: no way to paint there, but the text can still be saved.
  const url = info.pageUrl ?? '';
  await saveItems([
    {
      live: true,
      text: info.selectionText ?? '',
      created_at: Date.now(),
      source: {
        kind: 'article',
        title: tab?.title || url,
        url: /^https?:/.test(url) ? url : '',
      },
    },
  ]);
  if (tab?.id !== undefined) showSavedBadge(tab.id);
});

function showSavedBadge(tabId: number) {
  chrome.action.setBadgeText({ text: '✓', tabId });
  chrome.action.setBadgeBackgroundColor({ color: '#2c3fa8' });
  setTimeout(() => {
    chrome.action.setBadgeText({ text: '', tabId }).catch(() => {}); // the tab may be closed
  }, 2500);
}
