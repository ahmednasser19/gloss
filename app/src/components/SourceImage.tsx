import { useState } from 'react';
import { safeUrl } from '../lib/text';

// The article's or book's picture. Shows nothing when the site blocks or removed it.
export function SourceImage({ url, className }: { url: string; className: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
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
