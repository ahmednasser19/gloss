import { createElement } from '../dom';
import { askBackground } from '../messages';
import { importBooks } from './importBooks';

// Gloss opens the notebook with this at the end of the address when you press “Sync now”.
const START_NOW = '#gloss-sync';

const STYLE = `
  div {
    position: fixed; right: 22px; bottom: 22px; z-index: 99999; width: 290px; padding: 14px 16px;
    background: #20232e; color: #fff; border-radius: 14px; box-shadow: 0 8px 30px #0004;
    font: 500 15px/1.45 system-ui, "Segoe UI", sans-serif;
  }
  button {
    width: 100%; margin-top: 10px; padding: 9px 14px; border: 0; border-radius: 9px;
    background: #a9b6ff; color: #161a33; font: inherit; font-weight: 650; cursor: pointer;
  }
  button.quiet { margin-top: 4px; padding: 4px; background: none; color: #c9cddb; font-weight: 500; }
  button:disabled { opacity: 0.55; cursor: default; }
  progress { display: block; width: 100%; height: 6px; margin-top: 10px; accent-color: #ffd83d; }
  [hidden] { display: none; }
`;

function start() {
  const status = createElement('span', { role: 'status' });
  const progress = createElement('progress', { hidden: true, value: 0 });
  const newOnly = createElement('button', { onclick: () => run(false) }, 'Import new highlights');
  const everything = createElement(
    'button',
    { className: 'quiet', onclick: () => run(true) },
    'Import everything again',
  );
  const say = (text: string) => {
    status.textContent = text;
  };
  say('Bring your Kindle highlights into Gloss.');

  const host = document.createElement('gloss-kindle');
  host
    .attachShadow({ mode: 'closed' })
    .append(
      createElement('style', { textContent: STYLE }),
      createElement('div', {}, status, progress, newOnly, everything),
    );
  document.documentElement.append(host);

  async function run(isEverything: boolean) {
    newOnly.disabled = everything.disabled = true;
    progress.hidden = false;
    progress.value = 0;
    try {
      say('Looking through your library…');
      const summary = await importBooks({
        isEverything,
        onBook: (title, index, total) => {
          say(`${index + 1} of ${total}: ${title.slice(0, 70)}`);
          progress.value = index / total;
        },
      });
      progress.value = 1;
      const done = await askBackground('kindleDone', { error: '' });
      say(done?.isDaily ? `${summary} From now on, Gloss checks every day.` : summary);
    } catch (error) {
      say(error instanceof Error ? error.message : 'Something went wrong. Try again.');
    }
    newOnly.disabled = everything.disabled = false;
  }

  if (location.hash === START_NOW) run(false);
}

if (location.pathname.startsWith('/notebook')) start();
