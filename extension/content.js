// Paints with the CSS Highlight API, which never touches the page's own HTML,
// so sites like Medium keep working normally.
(() => {
  if (window.__gloss || !window.CSS?.highlights) return;
  window.__gloss = true;
  const COLORS = ['yellow', 'pink', 'blue', 'green', 'orange'];
  const paints = Object.fromEntries(
    COLORS.map(c => {
      const h = new Highlight();
      CSS.highlights.set('gloss-' + c, h);
      return [c, h];
    }),
  );
  let key = PageInfo.pageKey(),
    marks = [],
    ranges = new Map(),
    off = false,
    color = 'yellow',
    loading = null;
  const { textMap, locate, around } = PageText,
    { pageKey } = PageInfo;
  const source = () => PageInfo.source(key);
  const alive = () => !!chrome.runtime?.id;

  // ---- painting ----
  function paint() {
    COLORS.forEach(c => paints[c].clear());
    if (!marks.length) return ranges.clear();
    const map = textMap();
    ranges.clear();
    for (const m of marks) {
      const r = locate(map, m);
      if (r) {
        ranges.set(m.text, r);
        paints[m.color].add(r);
      }
    }
  }

  // ---- saving ----
  const send = item => chrome.runtime.sendMessage({ type: 'save', items: [{ live: true, source: source(), ...item }] });
  const store = m => chrome.runtime.sendMessage({ type: 'mark', page: key, text: m.text, mark: m });
  const selected = () =>
    getSelection()
      .toString()
      .replace(/\u00a0/g, ' ')
      .trim();

  // Marks the selected text and returns the mark. c: a colour, or nothing to keep an existing mark's colour.
  async function mark(c) {
    const sel = getSelection(),
      text = selected();
    if (!text || !sel.rangeCount || !alive()) return null;
    const range = sel.getRangeAt(0).cloneRange();
    // Wait for this page's saved marks, which matters right after moving to another article.
    if (pageKey() !== key) load();
    await loading;
    let m = marks.find(x => x.text === text);
    if (m) {
      if (!c) return m;
      m.color = c;
    } else marks.push((m = { text, color: c || color, note: '', at: Date.now(), ...around(range) }));
    if (c) chrome.storage.local.set({ color: (color = c) });
    getSelection().removeAllRanges();
    paint();
    store(m);
    send({ text, color: m.color, created_at: m.at }).then(r => {
      if (r && !r.ok && r.error !== 'offline')
        say(r.error === 'not-connected' ? 'Saved here. Connect the extension to sync it.' : r.error);
    });
    return m;
  }
  const highlight = async (c = color) => ({ ok: !!(await mark(c)) });
  // The note goes along only when it was edited here: Gloss may hold a newer one.
  const update = (m, withNote) => {
    const i = marks.findIndex(x => x.text === m.text);
    if (i < 0) marks.push(m);
    else marks[i] = m;
    paint();
    store(m);
    send({ text: m.text, color: m.color, created_at: m.at, ...(withNote ? { note: m.note } : {}) });
  };
  const remove = m => {
    marks = marks.filter(x => x.text !== m.text);
    paint();
    chrome.runtime.sendMessage({ type: 'unmark', page: key, text: m.text });
    send({ text: m.text, deleted: true });
  };

  // ---- the small bar ----
  const host = document.createElement('gloss-bar'),
    root = host.attachShadow({ mode: 'closed' });
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;top:0;left:0';
  root.innerHTML = `<style>
    *{box-sizing:border-box;font:500 14px/1.4 system-ui,"Segoe UI",sans-serif}
    #bar{position:fixed;display:none;background:#20232e;color:#fff;border-radius:11px;padding:5px;box-shadow:0 6px 24px #0004;width:max-content;max-width:300px}
    #bar.on{display:block;animation:in .12s ease}@keyframes in{from{opacity:0;transform:translateY(4px)}}@media(prefers-reduced-motion:reduce){#bar.on{animation:none}}
    .row{display:flex;align-items:center}
    button{border:0;background:none;color:#fff;cursor:pointer;height:34px;border-radius:7px;padding:0 10px}
    button:hover{background:#ffffff1f}button:focus-visible{outline:2px solid #a9b6ff}
    .d{width:32px;padding:0;display:grid;place-items:center}.d::before{content:"";width:18px;height:18px;border-radius:50%;background:var(--c)}
    .d[aria-pressed=true]::before{box-shadow:0 0 0 2px #20232e,0 0 0 4px #fff}
    textarea{width:280px;height:84px;margin:3px;border:0;border-radius:7px;background:#ffffff17;color:#fff;padding:9px;resize:vertical;outline:0;display:block}
    textarea::placeholder{color:#b9bdca}.end{justify-content:flex-end}.save{background:#a9b6ff!important;color:#161a33;font-weight:650}
    #say{position:fixed;right:20px;bottom:20px;background:#20232e;color:#fff;border-radius:10px;padding:11px 15px;display:none;max-width:320px}
  </style><div id="bar" role="toolbar" aria-label="Gloss"></div><div id="say" role="status"></div>`;
  document.documentElement.append(host);
  const bar = root.getElementById('bar'),
    sayEl = root.getElementById('say');
  let st;
  const say = t => {
    sayEl.textContent = t;
    sayEl.style.display = 'block';
    clearTimeout(st);
    st = setTimeout(() => (sayEl.style.display = 'none'), 4000);
  };
  const HEX = { yellow: '#ffd83d', pink: '#ff8db8', blue: '#6fbcff', green: '#84d66a', orange: '#ffa94d' };
  const hide = () => bar.classList.remove('on');
  // A note being written must never be closed by a stray click.
  const writing = () => {
    const t = bar.classList.contains('on') && bar.querySelector('textarea');
    return !!t && t.value !== t.defaultValue;
  };
  // Keep page shortcuts (Medium, YouTube, Gmail) from reacting while a note is typed.
  for (const ev of ['keydown', 'keyup', 'keypress']) host.addEventListener(ev, e => e.stopPropagation());

  function show(rect, m) {
    bar.innerHTML = `<div class="row">${COLORS.map(c => `<button class="d" data-c="${c}" style="--c:${HEX[c]}" aria-label="Highlight ${c}" ${m ? `aria-pressed="${m.color === c}"` : ''}></button>`).join('')}<button data-n>${m?.note ? 'Edit note' : 'Note'}</button>${m ? '<button data-x>Delete</button>' : ''}</div>`;
    place(rect);
    bar.onmousedown = e => {
      if (e.target.nodeName !== 'TEXTAREA') e.preventDefault();
    };
    bar.onclick = async e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.c) {
        if (m) {
          m.color = b.dataset.c;
          update(m);
        } else highlight(b.dataset.c);
        hide();
      } else if ('x' in b.dataset) {
        remove(m);
        hide();
      } else if ('n' in b.dataset) {
        // The text may already be highlighted: that opens its own note.
        m ||= await mark();
        if (!m) return hide();
        note(rect, m);
      }
    };
  }
  function note(rect, m) {
    bar.innerHTML =
      '<textarea dir="auto" placeholder="Write a note" aria-label="Note"></textarea><div class="row end"><button data-no>Cancel</button><button class="save">Save note</button></div>';
    const t = bar.querySelector('textarea');
    t.defaultValue = m.note;
    place(rect);
    t.focus();
    const save = () => {
      const text = t.value.trim();
      if (text !== m.note) {
        m.note = text;
        update(m, true);
      }
      hide();
    };
    bar.onclick = e => {
      if (e.target.closest('.save')) save();
      else if (e.target.closest('[data-no]')) hide();
    };
    t.onkeydown = e => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save();
      if (e.key === 'Escape') hide();
    };
  }
  function place(r) {
    bar.classList.add('on');
    const w = bar.offsetWidth,
      h = bar.offsetHeight,
      touch = matchMedia('(pointer:coarse)').matches;
    // Below the text on touch screens, where the system menu sits above it.
    const above = !touch && r.top - h - 8 > 4;
    bar.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    bar.style.top =
      Math.max(8, Math.min(innerHeight - h - 8, above ? r.top - h - 8 : r.bottom + (touch ? 28 : 8))) + 'px';
  }
  const editable = n =>
    (n?.nodeType === 1 ? n : n?.parentElement)?.closest?.('input,textarea,[contenteditable=""],[contenteditable=true]');
  function onSelect() {
    if (off || !alive() || writing()) return;
    const s = getSelection();
    if (s.isCollapsed || s.toString().trim().length < 2 || editable(s.anchorNode)) return;
    const rs = s.getRangeAt(0).getClientRects();
    if (rs.length) show(s.getRangeAt(0).getBoundingClientRect());
  }
  document.addEventListener(
    'pointerdown',
    e => {
      if (e.target !== host && !writing()) hide();
    },
    true,
  );
  document.addEventListener(
    'pointerup',
    e => {
      if (e.target !== host && e.pointerType === 'mouse') setTimeout(onSelect, 10);
    },
    true,
  );
  document.addEventListener('keyup', e => {
    if (e.shiftKey || e.key === 'Shift') onSelect();
  });
  let sel;
  document.addEventListener('selectionchange', () => {
    if (!matchMedia('(pointer:coarse)').matches) return;
    clearTimeout(sel);
    sel = setTimeout(onSelect, 500);
  });
  addEventListener(
    'scroll',
    () => {
      if (!bar.querySelector('textarea')) hide();
    },
    { passive: true, capture: true },
  );
  document.addEventListener('click', e => {
    if (e.target === host || writing() || !ranges.size || !getSelection().isCollapsed || e.target.closest?.('a,button'))
      return;
    for (const m of marks) {
      const r = ranges.get(m.text);
      if (!r) continue;
      for (const b of r.getClientRects())
        if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom)
          return setTimeout(() => show(b, m), 0);
    }
  });

  // ---- page life ----
  function load() {
    if (!alive()) return;
    const page = (key = pageKey());
    marks = [];
    paint();
    loading = chrome.storage.local.get(['pages', 'color', 'paused']).then(s => {
      if (page !== key) return; // moved on again meanwhile
      marks = s.pages?.[key] || [];
      color = s.color || 'yellow';
      off = (s.paused || []).includes(location.hostname);
      paint();
    });
  }
  chrome.storage.onChanged.addListener(c => {
    // Highlighted or changed in another tab.
    const now = c.pages && (c.pages.newValue?.[key] || []);
    if (now && JSON.stringify(now) !== JSON.stringify(marks)) {
      marks = now;
      paint();
    }
    if (c.paused) off = (c.paused.newValue || []).includes(location.hostname);
  });
  let t,
    tries = 0;
  new MutationObserver(() => {
    if (pageKey() !== key) {
      tries = 0;
      hide();
      load();
      return;
    } // moved to another article without a reload
    // Text loaded late, or the site redrew it: find the marks again.
    const lost =
      marks.length &&
      (ranges.size < marks.length || [...ranges.values()].some(r => r.collapsed || !r.startContainer.isConnected));
    if (lost && !t && tries < 40)
      t = setTimeout(() => {
        t = 0;
        tries++;
        paint();
      }, 600);
  }).observe(document.documentElement, { childList: true, subtree: true });
  chrome.runtime.onMessage.addListener((m, _, reply) => {
    if (m.type === 'highlight') {
      if (writing()) return reply({ ok: false });
      highlight().then(r => {
        hide();
        reply({ ok: r.ok });
      });
      return true;
    }
    if (m.type === 'page') reply({ marks, off, host: location.hostname });
    if (m.type === 'jump') {
      const r = ranges.get(m.text);
      r?.startContainer.parentElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      reply({ ok: !!r });
    }
  });
  load();
})();
