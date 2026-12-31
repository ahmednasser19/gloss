import { createElement } from '../dom';
import { COLOR_HEX, COLORS, type Color, type Mark } from '../types';
import { BAR_STYLE } from './barStyle';

export interface BarActions {
  onColor: (color: Color, mark: Mark | null) => void;
  onDelete: (mark: Mark) => void;
  onNote: (mark: Mark, note: string) => void;
  // Marks the selection, so that a note can be added to it.
  markSelection: () => Promise<Mark | null>;
}

const isTouch = () => matchMedia('(pointer: coarse)').matches;

// The small bar next to a selection or a mark. It lives in a closed shadow root,
// so the page cannot style it, read it or press its buttons.
export function createBar(actions: BarActions) {
  const bar = createElement('div', { id: 'bar', role: 'toolbar', ariaLabel: 'Gloss' });
  const message = createElement('div', { id: 'message', role: 'status' });
  const host = document.createElement('gloss-bar');
  host.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; top: 0; left: 0';
  host
    .attachShadow({ mode: 'closed' })
    .append(createElement('style', { textContent: BAR_STYLE }), bar, message);
  document.documentElement.append(host);

  // Keep page shortcuts (Medium, YouTube, Gmail) from reacting while a note is typed.
  for (const type of ['keydown', 'keyup', 'keypress']) {
    host.addEventListener(type, event => event.stopPropagation());
  }
  // Pressing a button must not clear the selection on the page.
  bar.addEventListener('mousedown', event => {
    if (!(event.target instanceof HTMLTextAreaElement)) event.preventDefault();
  });

  const hide = () => bar.classList.remove('on');
  const noteField = () => (bar.classList.contains('on') ? bar.querySelector('textarea') : null);

  function place(target: DOMRect) {
    bar.classList.add('on');
    const { offsetWidth: width, offsetHeight: height } = bar;
    const gap = isTouch() ? 28 : 8;
    // Below the text on touch screens, where the system menu sits above it.
    const isAbove = !isTouch() && target.top - height - 8 > 4;
    const left = target.left + target.width / 2 - width / 2;
    const top = isAbove ? target.top - height - 8 : target.bottom + gap;
    bar.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, left))}px`;
    bar.style.top = `${Math.max(8, Math.min(innerHeight - height - 8, top))}px`;
  }

  function colorButton(color: Color, mark: Mark | null) {
    const button = createElement('button', {
      className: 'color',
      ariaLabel: `Highlight ${color}`,
      ariaPressed: mark && String(mark.color === color),
      onclick: () => {
        actions.onColor(color, mark);
        hide();
      },
    });
    button.style.setProperty('--color', COLOR_HEX[color]);
    return button;
  }

  // mark: null for a new selection.
  function show(target: DOMRect, mark: Mark | null = null) {
    const openNote = async () => {
      // The text may already be highlighted: that opens its own note.
      const marked = mark ?? (await actions.markSelection());
      if (marked) showNote(target, marked);
      else hide();
    };
    const row = createElement(
      'div',
      { className: 'row' },
      ...COLORS.map(color => colorButton(color, mark)),
      createElement('button', { onclick: openNote }, mark?.note ? 'Edit note' : 'Note'),
    );
    if (mark) {
      const remove = () => {
        actions.onDelete(mark);
        hide();
      };
      row.append(createElement('button', { onclick: remove }, 'Delete'));
    }
    bar.replaceChildren(row);
    place(target);
  }

  function showNote(target: DOMRect, mark: Mark) {
    const field = createElement('textarea', {
      dir: 'auto',
      placeholder: 'Write a note',
      ariaLabel: 'Note',
      defaultValue: mark.note,
    });
    const save = () => {
      const note = field.value.trim();
      if (note !== mark.note) actions.onNote(mark, note);
      hide();
    };
    field.addEventListener('keydown', event => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) save();
      if (event.key === 'Escape') hide();
    });
    const buttons = createElement(
      'div',
      { className: 'row end' },
      createElement('button', { onclick: hide }, 'Cancel'),
      createElement('button', { className: 'save', onclick: save }, 'Save note'),
    );
    bar.replaceChildren(field, buttons);
    place(target);
    field.focus();
  }

  let messageTimer: ReturnType<typeof setTimeout> | undefined;
  function say(text: string) {
    message.textContent = text;
    message.style.display = 'block';
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message.style.display = 'none';
    }, 4000);
  }

  return {
    show,
    hide,
    say,
    isTarget: (event: Event) => event.target === host,
    hasNoteOpen: () => noteField() !== null,
    // A note being written must never be closed by a stray click.
    isWriting: () => {
      const field = noteField();
      return field !== null && field.value !== field.defaultValue;
    },
  };
}
