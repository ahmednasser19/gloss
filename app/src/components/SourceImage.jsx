import { useState } from 'react';
import { safeUrl } from '../lib/text.js';

// The article's or book's picture. Shows nothing when the site blocks or removed it.
export function SourceImage({ url, className }) {
  const [failedUrl, setFailedUrl] = useState(null);
  if (!safeUrl(url) || url === failedUrl) return null;
  return (
    <img
      className={className}
      src={url}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(url)}
    />
  );
}
