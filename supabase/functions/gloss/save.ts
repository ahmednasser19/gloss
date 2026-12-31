// Saves what the iPhone shortcut sends, and answers with a sentence for its notification.

export interface SaveReply {
  data: unknown; // how many highlights were saved, or what went wrong
  isOk: boolean;
}
type Capture = (fields: Record<string, string>) => Promise<SaveReply>;

const text = (value: unknown) => (typeof value === 'string' ? value : '');

export async function saveFromPhone(body: Record<string, unknown>, capture: Capture) {
  const code = text(body.code).trim();
  if (!code) return 'Not saved: the code is missing. Copy it in Gloss, under Settings.';

  const { data, isOk } = await capture({
    p_code: code,
    p_text: text(body.text),
    p_url: text(body.link),
    p_title: text(body.title),
    p_image_text: text(body.pictureText),
  });
  if (isOk) return data === 0 ? 'Not saved: select some text first.' : 'Saved ✓';

  switch ((data as { code?: string } | null)?.code) {
    case '28000':
      return 'Not saved: this code no longer works. Get a new one in Gloss, under Settings.';
    case '22023':
      return 'Not saved: only a link was shared. Select some text first.';
    default:
      console.error('Saving failed', data);
      return 'Not saved: the server had a problem. Try again later.';
  }
}
