// Finds highlighted text again after a page reloads.
const PageText = (() => {
  const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|SELECT|TEMPLATE)$/;
  function textMap() {
    const nodes = [];
    let text = '';
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (SKIP.test(n.parentNode?.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    // Whitespace is ignored on both sides, so line breaks and markup changes do not matter.
    while (w.nextNode()) {
      const n = w.currentNode,
        v = n.nodeValue;
      for (let i = 0; i < v.length; i++)
        if (!/\s/.test(v[i])) {
          nodes.push(n, i);
          text += v[i];
        }
    }
    return { nodes, text };
  }
  const tight = s => s.replace(/\s+/g, '');
  function locate(map, m) {
    const q = tight(m.text);
    if (!q) return null;
    let best = -1,
      score = -1;
    for (let i = map.text.indexOf(q); i >= 0; i = map.text.indexOf(q, i + 1)) {
      let s = 0;
      while (s < m.before.length && map.text[i - 1 - s] === m.before[m.before.length - 1 - s]) s++;
      let t = 0;
      const end = i + q.length;
      while (t < m.after.length && map.text[end + t] === m.after[t]) t++;
      if (s + t > score) {
        score = s + t;
        best = i;
      }
    }
    if (best < 0) return null;
    const r = document.createRange(),
      z = (best + q.length - 1) * 2;
    r.setStart(map.nodes[best * 2], map.nodes[best * 2 + 1]);
    r.setEnd(map.nodes[z], map.nodes[z + 1] + 1);
    return r;
  }
  function around(range) {
    const map = textMap(),
      idx = (node, o, end) => {
        for (let i = 0; i < map.nodes.length; i += 2) {
          const c = range.comparePoint(map.nodes[i], map.nodes[i + 1]);
          if (c === 0) return i / 2;
          if (c > 0) return -1;
        }
        return -1;
      };
    const a = idx();
    if (a < 0) return { before: '', after: '' };
    const len = tight(range.toString()).length;
    return { before: map.text.slice(Math.max(0, a - 32), a), after: map.text.slice(a + len, a + len + 32) };
  }

  return { textMap, locate, around };
})();
