// Reads what a page says about itself: title, author, address and main picture.
const PageInfo = (() => {
  const pageKey = () =>
    location.href
      .replace(/#.*$/, '')
      .replace(/([?&])(utm_[^=&]*|source|sk|gi|fbclid|gclid|mc_cid|mc_eid)=[^&]*/g, '$1')
      .replace(/&+/g, '&')
      .replace('?&', '?')
      .replace(/[?&]+$/, '')
      .replace(/\/+$/, '');

  const meta = (...n) => {
    for (const k of n) {
      const v = document.querySelector(`meta[property="${k}"],meta[name="${k}"]`)?.content?.trim();
      if (v) return v;
    }
    return '';
  };
  const https = u => (/^https?:\/\//.test(u) ? u : '');
  // The article's share image, or else the first large picture in the article.
  const image = () => {
    const big = () => {
      const i = [...document.querySelectorAll('article img, main img')].find(
        x => x.naturalWidth >= 400 && x.naturalHeight >= 200,
      );
      return i?.currentSrc || i?.src || '';
    };
    const u = meta('og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src') || big();
    try {
      const full = u ? https(new URL(u, location.href).href) : '';
      return full.length <= 2000 ? full : '';
    } catch {
      return '';
    }
  };
  const source = key => {
    const author = meta('author', 'article:author', 'twitter:creator', 'citation_author');
    return {
      kind: 'article',
      // Cut by whole characters, so an emoji is never split in two.
      title: [...(meta('og:title', 'twitter:title', 'citation_title') || document.title || location.hostname)]
        .slice(0, 400)
        .join(''),
      author: https(author) ? '' : author,
      url: key,
      cover: image(),
    };
  };

  return { pageKey, source };
})();
