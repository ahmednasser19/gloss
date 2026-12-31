// Saves what the iPhone shortcut sends, and answers with a sentence for its notification.

export interface SaveReply {
  data: unknown; // how many highlights were saved, or what went wrong
  isOk: boolean;
}
type Capture = (fields: Record<string, string>) => Promise<SaveReply>;

type FindTitle = (address: string) => Promise<string>;

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const linkIn = (words: string) => words.match(/https?:\/\/\S+/i)?.[0] ?? '';

export async function saveFromPhone(
  body: Record<string, unknown>,
  capture: Capture,
  findTitle: FindTitle,
) {
  const code = text(body.code).trim();
  if (!code) return 'Not saved: the code is missing. Copy it in Gloss, under Settings.';

  // The shortcut asks for a name or a link when an app shares only text.
  const answer = text(body.title).trim();
  const link = text(body.link) || linkIn(answer);
  const pictureText = text(body.pictureText);
  let title = linkIn(answer) ? '' : answer;
  if (linkIn(link) && !title && !pictureText) {
    // Saving nothing checks the code, so strangers cannot make the server open pages.
    const { isOk: isKnown } = await capture({ p_code: code });
    if (isKnown) title = await findTitle(linkIn(link));
  }

  const { data, isOk } = await capture({
    p_code: code,
    p_text: text(body.text),
    p_url: link,
    p_title: title,
    p_image_text: pictureText,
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
