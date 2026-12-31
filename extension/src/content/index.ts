import type { PageRequests } from '../messages';
import type { Color } from '../types';
import { createBar } from './bar';
import { createMarks, isConnected } from './marks';
import { createPainter } from './painter';

const REPAINT_DELAY = 600;
const MAX_REPAINTS = 40;

function start() {
  const painter = createPainter();
  const marks = createMarks(painter.paint);
  const bar = createBar({
    onColor: (color, mark) => (mark ? marks.recolor(mark, color) : markSelection(color)),
    onDelete: marks.remove,
    onNote: marks.setNote,
    markSelection: () => markSelection(null),
  });

  // ---- marking ----
  async function markSelection(color: Color | null) {
    const selection = getSelection();
    const text = selection
      ?.toString()
      .replace(/\u00a0/g, ' ')
      .trim();
    if (!selection?.rangeCount || !text || !isConnected()) return null;

    const range = selection.getRangeAt(0).cloneRange();
    const { mark, saved } = await marks.add(text, range, color);
    if (saved) {
      getSelection()?.removeAllRanges();
      saved.then(result => {
        if (result.ok || result.error === 'offline') return;
        const isWaiting = result.error === 'not-connected';
        bar.say(isWaiting ? 'Saved here. Connect the extension to sync it.' : result.error);
      });
    }
    return mark;
  }

  // ---- when the bar appears ----
  function showForSelection() {
    if (marks.isPaused() || !isConnected() || bar.isWriting()) return;
    const selection = getSelection();
    if (!selection || selection.isCollapsed || selection.toString().trim().length < 2) return;
    if (isEditable(selection.anchorNode)) return;
    const range = selection.getRangeAt(0);
    if (range.getClientRects().length) bar.show(range.getBoundingClientRect());
  }

  function showForMark(event: MouseEvent) {
    if (bar.isTarget(event) || bar.isWriting() || !isConnected()) return;
    if (!getSelection()?.isCollapsed) return;
    if (event.target instanceof Element && event.target.closest('a, button')) return;
    const found = painter.findAt(marks.list(), event.clientX, event.clientY);
    if (found) setTimeout(() => bar.show(found.box, found.mark));
  }

  const onCapture = { capture: true, passive: true };
  document.addEventListener(
    'pointerdown',
    event => {
      if (!bar.isTarget(event) && !bar.isWriting()) bar.hide();
    },
    onCapture,
  );
  document.addEventListener(
    'pointerup',
    event => {
      if (!bar.isTarget(event) && event.pointerType === 'mouse') setTimeout(showForSelection, 10);
    },
    onCapture,
  );
  document.addEventListener('keyup', event => {
    if (event.shiftKey || event.key === 'Shift') showForSelection();
  });
  document.addEventListener('click', showForMark);
  addEventListener(
    'scroll',
    () => {
      if (!bar.hasNoteOpen()) bar.hide();
    },
    onCapture,
  );

  // Touch screens have no "finished selecting" event, so wait until the selection rests.
  let selectionTimer: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener('selectionchange', () => {
    if (!matchMedia('(pointer: coarse)').matches) return;
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(showForSelection, 500);
  });

  // ---- following the page ----
  let repaints = 0;
  let repaintTimer: ReturnType<typeof setTimeout> | undefined;
  const repaintLater = () => {
    if (repaintTimer || repaints >= MAX_REPAINTS) return;
    repaintTimer = setTimeout(() => {
      repaintTimer = undefined;
      repaints++;
      painter.paint(marks.list());
    }, REPAINT_DELAY);
  };
  new MutationObserver(() => {
    if (marks.followPage()) {
      repaints = 0;
      bar.hide();
    } else if (marks.list().length && painter.hasLost(marks.list())) repaintLater();
  }).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') marks.refresh();
  });

  // ---- requests from the popup and the background script ----
  const handlers: {
    [T in keyof PageRequests]: (
      ask: PageRequests[T]['ask'],
    ) => PageRequests[T]['answer'] | Promise<PageRequests[T]['answer']>;
  } = {
    highlight: async () => {
      if (bar.isWriting()) return { ok: false };
      const mark = await markSelection(marks.lastColor());
      bar.hide();
      return { ok: mark !== null };
    },
    page: () => ({ marks: marks.list(), host: location.hostname }),
    jump: ({ text }) => {
      const target = painter.rangeOf({ text })?.startContainer.parentElement;
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return { ok: Boolean(target) };
    },
    refresh: async () => {
      await marks.refresh();
      return { ok: true };
    },
  };
  chrome.runtime.onMessage.addListener((message, _, reply) => {
    if (!Object.hasOwn(handlers, message?.type)) return false;
    const handler = handlers[message.type as keyof PageRequests];
    Promise.resolve(handler(message)).then(reply, () => reply({ ok: false }));
    return true;
  });

  marks.refresh();
}

function isEditable(node: Node | null) {
  const element = node instanceof Element ? node : node?.parentElement;
  const fields = 'input, textarea, [contenteditable=""], [contenteditable=true]';
  return Boolean(element?.closest(fields));
}

declare global {
  interface Window {
    __gloss?: boolean;
  }
}
if (!window.__gloss && CSS.highlights) {
  window.__gloss = true;
  start();
}
