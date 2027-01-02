import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { addHighlights, clearLibrary, editHighlight, libraryStore } from '../lib/library';
import { refreshReview, resetReview } from '../lib/review';
import { toastStore } from '../lib/toast';
import { book, openApp } from './helpers';

// Actions are in the menu behind the three dots.
async function chooseAction(user: UserEvent, action: string, menu = 'More actions') {
  await user.click(await screen.findByRole('button', { name: menu }));
  await user.click(await screen.findByRole('menuitem', { name: action }));
}
const confirmDelete = async (user: UserEvent) =>
  user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));

const only = () => {
  const [highlight] = libraryStore.state.highlights;
  if (!highlight) throw new Error('The library is empty');
  return highlight;
};
const textIn = (label: string) => screen.getByLabelText<HTMLTextAreaElement>(label).value;

beforeEach(async () => {
  await clearLibrary();
  resetReview();
  toastStore.setState(() => null);
});

test('an empty library explains how to start', async () => {
  openApp();
  expect(await screen.findByText('Start your library')).toBeTruthy();
});

test('every tab opens its screen', async () => {
  await addHighlights([{ source: book('Dune'), text: 'Fear is the mind-killer', tags: ['quote'] }]);
  const { user } = openApp();
  const nav = await screen.findByRole('navigation', { name: 'Main' });
  const titles = {
    Highlights: 'All highlights',
    Favourites: 'Favourites',
    '#quote': '#quote',
    Settings: 'Settings',
    Library: 'Library',
  };
  for (const [tab, title] of Object.entries(titles)) {
    await user.click(within(nav).getByRole('link', { name: name => name.startsWith(tab) }));
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
  }
});

test('opening a source shows its highlights', async () => {
  await addHighlights([{ source: book('Dune', 'Frank Herbert'), text: 'Fear' }]);
  const { user, router } = openApp();
  await user.click(await screen.findByRole('link', { name: /Dune.*1 highlight/ }));
  expect(await screen.findByRole('button', { name: 'Copy as Markdown' })).toBeTruthy();
  expect(router.state.location.pathname).toMatch(/^\/source\//);
});

test('searching finds words in any field and ignores accents', async () => {
  await addHighlights([
    { source: book('Café'), text: 'one' },
    { source: book('Dune'), text: 'two' },
  ]);
  const { user } = openApp();
  await user.type(await screen.findByLabelText('Search everything'), 'cafe');
  expect(await screen.findByText('1 result')).toBeTruthy();
  expect(screen.queryByText('two')).toBeNull();
});

test('adding a highlight by hand', async () => {
  const { user } = openApp();
  await user.click(await screen.findByRole('link', { name: 'Add & Sync' }));
  await user.click(await screen.findByRole('button', { name: /^Add a highlight/ }));
  await user.type(screen.getByLabelText('Passage'), 'A new passage');
  await user.type(screen.getByLabelText('Book or article'), 'My Book');
  await user.click(screen.getByRole('button', { name: 'Add' }));
  expect(await screen.findByText('Highlight added')).toBeTruthy();
  expect(only()).toMatchObject({ text: 'A new passage', color: 'yellow' });
  await waitFor(() => expect(screen.queryByLabelText('Passage')).toBeNull());
});

describe('a highlight', () => {
  beforeEach(() => addHighlights([{ source: book('Dune'), text: 'Fear', note: 'old' }]));

  test('a note being written survives pressing the star and a sync', async () => {
    const { user } = openApp('/all');
    await chooseAction(user, 'Edit note');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(document.activeElement?.tagName).toBe('TEXTAREA');
    await user.type(screen.getByLabelText('Note'), ' and new');
    await user.click(screen.getByRole('button', { name: 'Favourite' }));
    await editHighlight(only().id, { color: 'blue' });
    expect(textIn('Note')).toBe('old and new');
    await user.click(screen.getByRole('button', { name: 'Save note' }));
    expect(only()).toMatchObject({ note: 'old and new', favorite: true, color: 'blue' });
  });

  test('its text can be corrected, but not emptied', async () => {
    const { user } = openApp('/all');
    await chooseAction(user, 'Edit text');
    const text = screen.getByLabelText('Highlighted text');
    await user.clear(text);
    await user.click(screen.getByRole('button', { name: 'Save text' }));
    expect(only().text).toBe('Fear');
    await user.type(text, 'Fear is the mind-killer');
    await user.click(screen.getByRole('button', { name: 'Save text' }));
    expect(only()).toMatchObject({ text: 'Fear is the mind-killer', note: 'old' });
  });

  test('tags can be edited', async () => {
    const { user } = openApp('/all');
    await chooseAction(user, 'Add tags');
    await user.type(screen.getByLabelText('Tags'), '#one, two, one');
    await user.click(screen.getByRole('button', { name: 'Save tags' }));
    expect(only().tags).toEqual(['one', 'two']);
  });

  test('deleting can be undone', async () => {
    const { user } = openApp('/all');
    await chooseAction(user, 'Delete');
    await confirmDelete(user);
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(only().text).toBe('Fear');
  });

  test('details of its source can be edited', async () => {
    const { user } = openApp(`/source/${only().source_id}`);
    await user.click(await screen.findByRole('button', { name: 'Edit details' }));
    const title = screen.getByLabelText('Title');
    await user.clear(title);
    await user.type(title, 'Dune Messiah');
    await user.click(screen.getByRole('button', { name: 'Save details' }));
    expect(await screen.findByRole('heading', { name: 'Dune Messiah' })).toBeTruthy();
  });

  test('its source can be edited from the library', async () => {
    const { user } = openApp();
    await chooseAction(user, 'Edit details', 'Actions for Dune');
    await user.type(screen.getByLabelText('Title'), ' Messiah');
    await user.click(screen.getByRole('button', { name: 'Save details' }));
    expect(await screen.findByRole('button', { name: 'Actions for Dune Messiah' })).toBeTruthy();
  });

  test('its source is deleted only after confirming, and can be brought back', async () => {
    const { user } = openApp();
    const askToDelete = async () => {
      await chooseAction(user, 'Delete', 'Actions for Dune');
      return within(await screen.findByRole('dialog', { name: 'Delete “Dune”?' }));
    };
    await user.click((await askToDelete()).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(only().text).toBe('Fear');

    await user.click((await askToDelete()).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(libraryStore.state.sources).toHaveLength(0));
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(only().text).toBe('Fear');
  });
});

describe('review', () => {
  beforeEach(async () => {
    await addHighlights([
      { source: book('Dune'), text: 'Fear', note: 'my note' },
      { source: book('Emma'), text: 'Handsome, clever, and rich' },
    ]);
    refreshReview(libraryStore.state);
  });
  const steps = () => libraryStore.state.highlights.map(highlight => highlight.review_step);

  test('goes through the set, and going back counts nothing twice', async () => {
    const { user } = openApp('/review');
    expect(await screen.findByText('1 of 2')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('2 of 2')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('1 of 2')).toBeTruthy();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(await screen.findByText('Done for today')).toBeTruthy();
    expect(steps()).toEqual([1, 1]);
  });

  test('a highlight can be hidden from it, and brought back', async () => {
    const { user } = openApp('/review');
    const hidden = () => libraryStore.state.highlights.filter(({ review_at }) => review_at === -1);
    await user.click(await screen.findByRole('button', { name: 'Don’t show this one again' }));
    expect(screen.getByText('2 of 2')).toBeTruthy();
    expect(hidden()).toHaveLength(1);
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(screen.getByText('1 of 2')).toBeTruthy();
    expect(hidden()).toHaveLength(0);
  });
});

describe('selecting several highlights', () => {
  const texts = () => libraryStore.state.highlights.map(highlight => highlight.text).sort();

  beforeEach(async () => {
    const source = book('Dune');
    await addHighlights([
      { source, text: 'one', tags: ['old'] },
      { source, text: 'two' },
      { source, text: 'three' },
    ]);
  });

  test('deletes only the ticked ones, and can undo it', async () => {
    const { user } = openApp('/all');
    await user.click(await screen.findByRole('button', { name: 'Select' }));
    await user.click(screen.getByRole('checkbox', { name: /one/ }));
    await user.click(screen.getByRole('checkbox', { name: /two/ }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await confirmDelete(user);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(texts()).toEqual(['three']);
    expect(screen.queryByRole('checkbox')).toBeNull();
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(texts()).toEqual(['one', 'three', 'two']);
  });

  test('tags, recolours and stars them together', async () => {
    const { user } = openApp('/all');
    await user.click(await screen.findByRole('button', { name: 'Select' }));
    await user.click(screen.getByRole('button', { name: 'Select all 3' }));
    await user.click(screen.getByRole('button', { name: 'pink' }));
    await user.click(screen.getByRole('button', { name: 'Star' }));
    await user.click(screen.getByRole('button', { name: 'Tag' }));
    await user.type(screen.getByLabelText('Tags to add'), 'new');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    const { highlights } = libraryStore.state;
    expect(highlights.every(({ color, favorite }) => color === 'pink' && favorite)).toBe(true);
    expect(highlights.find(({ text }) => text === 'one')?.tags).toEqual(['old', 'new']);
  });

  test('never touches a ticked highlight that a search is hiding', async () => {
    const { user } = openApp('/all');
    await user.click(await screen.findByRole('button', { name: 'Select' }));
    await user.click(screen.getByRole('button', { name: 'Select all 3' }));
    await user.type(screen.getByLabelText('Search'), 'two');
    expect(await screen.findByText('1 selected')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await confirmDelete(user);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(texts()).toEqual(['one', 'three']);
  });
});

test('importing a file from Settings', async () => {
  const { user, router } = openApp('/settings');
  const csv = 'Highlight,Book Title\n"Hello, world",Greetings';
  const file = new File([csv], 'readwise.csv', { type: 'text/csv' });
  await user.upload(await screen.findByLabelText('Files to import'), file);
  expect(await screen.findByText('1 highlight added')).toBeTruthy();
  expect(only().text).toBe('Hello, world');
  await user.click(screen.getByRole('button', { name: 'Open library' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/'));
});
