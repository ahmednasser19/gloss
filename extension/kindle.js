// Reads your own Kindle notebook, page by page, from the tab where you are signed in.
(() => {
  if (!location.pathname.startsWith('/notebook')) return;
  const host = document.createElement('gloss-kindle'),
    root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    div{position:fixed;right:22px;bottom:22px;z-index:99999;background:#20232e;color:#fff;border-radius:14px;padding:14px 16px;font:500 15px/1.45 system-ui,"Segoe UI",sans-serif;box-shadow:0 8px 30px #0004;width:290px}
    button{font:inherit;font-weight:650;border:0;border-radius:9px;background:#a9b6ff;color:#161a33;padding:9px 14px;cursor:pointer;width:100%;margin-top:10px}
    button.t{background:none;color:#c9cddb;font-weight:500;padding:4px;margin-top:4px}button:disabled{opacity:.55;cursor:default}
    i{display:block;height:6px;border-radius:2px;background:#ffffff26;margin-top:10px;overflow:hidden}i b{display:block;height:100%;width:0;background:#ffd83d;transition:width .3s}
  </style><div role="region" aria-label="Gloss"><span role="status">Bring your Kindle highlights into Gloss.</span><i hidden><b></b></i><button id="go">Import new highlights</button><button id="all" class="t">Import everything again</button></div>`;
  document.documentElement.append(host);
  const $ = s => root.querySelector(s),
    say = t => {
      $('span').textContent = t;
    };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function page(query) {
    for (let n = 0; ; n++) {
      const r = await fetch('/notebook' + query, { credentials: 'include' });
      if (r.redirected && /signin|\/ap\//.test(r.url))
        throw new Error('Amazon asked you to sign in again. Sign in, then try once more.');
      if (r.ok) {
        const d = new DOMParser().parseFromString(await r.text(), 'text/html');
        if (d.querySelector('input[type=password], #captchacharacters'))
          throw new Error('Amazon wants to check it is you. Reload this page, then try again.');
        return d;
      }
      if (n >= 3) throw new Error(`Amazon could not load the notebook (${r.status}). Try again later.`);
      await wait(1500 * 2 ** n);
    }
  }
  const val = (d, c) =>
    d.querySelector('.kp-notebook-' + c)?.value || d.querySelector('.kp-notebook-' + c)?.getAttribute('value') || '';

  async function books() {
    const found = new Map();
    let token = '',
      seen = new Set();
    do {
      const d = await page(token ? `?library=list&token=${token}` : '');
      for (const b of d.querySelectorAll('.kp-notebook-library-each-book'))
        found.set(b.id, {
          asin: b.id,
          title: b.querySelector('h2')?.textContent.trim() || b.id,
          author: (b.querySelector('p.kp-notebook-searchable')?.textContent || '').replace(/^[^:]*:\s*/, '').trim(),
          cover: (b.querySelector('img')?.src || '').replace(/\._S[XY]\d+\./, '._SY400.'),
          date: b.querySelector('[id^="kp-notebook-annotated-date"]')?.value || '',
        });
      token = val(d, 'library-next-page-start');
      if (seen.has(token)) break;
      seen.add(token);
    } while (token);
    return [...found.values()];
  }
  async function highlights(b) {
    const out = [],
      seen = new Set();
    let token = '',
      state = '',
      hidden = 0;
    const source = { kind: 'book', title: b.title, author: b.author, cover: b.cover };
    do {
      const d = await page(`?asin=${encodeURIComponent(b.asin)}&contentLimitState=${state}&token=${token}`);
      for (const row of d.querySelectorAll('.a-row.a-spacing-base')) {
        const text = row.querySelector('#highlight')?.textContent.trim() || '';
        const n = row.querySelector('#note');
        n?.querySelectorAll('br').forEach(x => x.replaceWith('\n'));
        const note = n?.textContent.trim() || '';
        if (!text && !note) {
          if (row.querySelector('.kp-notebook-highlight')) hidden++;
          continue;
        }
        const color =
          row
            .querySelector('.kp-notebook-highlight')
            ?.className.match(/kp-notebook-highlight-(yellow|pink|blue|orange)/)?.[1] || 'yellow';
        out.push({ source, text, note, color, location: row.querySelector('#kp-annotation-location')?.value || '' });
      }
      token = val(d, 'annotations-next-page-start');
      state = val(d, 'content-limit-state');
      if (seen.has(token)) break;
      seen.add(token);
      if (token) await wait(250);
    } while (token);
    return { out, hidden };
  }

  async function run(all) {
    root.querySelectorAll('button').forEach(b => (b.disabled = true));
    $('i').hidden = false;
    $('b').style.width = '0';
    let n = 0,
      hidden = 0,
      res = { ok: true };
    try {
      say('Looking through your library…');
      const { kindle = {} } = await chrome.storage.local.get('kindle'),
        list = await books();
      if (!list.length)
        throw new Error(
          'No books with highlights were found here. Check that you are signed in to the right Amazon account.',
        );
      const todo = all ? list : list.filter(b => !b.date || kindle[b.asin] !== b.date);
      for (const [i, b] of todo.entries()) {
        say(`${i + 1} of ${todo.length}: ${b.title.slice(0, 70)}`);
        const h = await highlights(b);
        hidden += h.hidden;
        n += h.out.length;
        if (h.out.length) res = await chrome.runtime.sendMessage({ type: 'save', items: h.out });
        // An annotation made later today carries the same date, so today's books are read again next time.
        const recent = !(Date.now() - Date.parse(b.date.replace(/^\w+,?\s+(?=\w+ \d)/, '')) >= 1728e5);
        kindle[b.asin] = recent ? '' : b.date;
        await chrome.storage.local.set({ kindle });
        $('b').style.width = `${((i + 1) / todo.length) * 100}%`;
        await wait(250);
      }
      say(
        (todo.length
          ? `Done. Read ${n} highlight${n === 1 ? '' : 's'} from ${todo.length} book${todo.length === 1 ? '' : 's'}.`
          : 'You are up to date.') +
          (hidden ? ` Amazon hides ${hidden} because the publisher limits copying.` : '') +
          (res?.ok
            ? ''
            : res?.error === 'not-connected'
              ? ' They are waiting in the extension. Connect it to Gloss to finish.'
              : ' They will be sent when the connection is back.'),
      );
    } catch (e) {
      say(e.message);
    }
    root.querySelectorAll('button').forEach(b => (b.disabled = false));
  }
  $('#go').onclick = () => run(false);
  $('#all').onclick = () => run(true);
})();
