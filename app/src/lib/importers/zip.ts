// Reads the text files in a zip whose name passes the test.
// The numbers below are fixed positions from the zip format.
const END_SIGNATURE = 0x06054b50;

interface ZipEntry {
  name: string;
  isCompressed: boolean;
  size: number;
  offset: number;
}

export async function unzip(buffer: ArrayBuffer, isWanted: (name: string) => boolean) {
  const view = new DataView(buffer);
  const texts: string[] = [];
  for (const entry of listEntries(view)) {
    if (isWanted(entry.name)) texts.push(await readEntry(view, entry));
  }
  return texts;
}

function listEntries(view: DataView<ArrayBuffer>) {
  let end = view.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== END_SIGNATURE) end--;
  if (end < 0) throw new Error('This zip file could not be read.');

  const entries: ZipEntry[] = [];
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left--) {
    const nameLength = view.getUint16(at + 28, true);
    entries.push({
      name: new TextDecoder().decode(new Uint8Array(view.buffer, at + 46, nameLength)),
      isCompressed: view.getUint16(at + 10, true) !== 0,
      size: view.getUint32(at + 20, true),
      offset: view.getUint32(at + 42, true),
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return entries;
}

function readEntry(view: DataView<ArrayBuffer>, { offset, size, isCompressed }: ZipEntry) {
  const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
  const data = new Blob([new Uint8Array(view.buffer, start, size)]);
  if (!isCompressed) return data.text();
  return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}
