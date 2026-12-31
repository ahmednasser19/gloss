import type { NewHighlight } from '../../types';
import { readBackup } from './backup';
import { readClippings } from './clippings';
import { readCsv } from './csv';
import { readHtml } from './html';
import { unzip } from './zip';

export const IMPORT_TYPES = '.txt,.html,.htm,.csv,.json,.zip';

// Turns an exported file into items for addHighlights. Everything is read on this device.
export async function readImportFile(file: File): Promise<NewHighlight[]> {
  const buffer = await file.arrayBuffer();
  const name = file.name.toLowerCase();
  if (name.endsWith('.zip')) return readMediumArchive(buffer);

  const text = new TextDecoder().decode(buffer).replace(/^\ufeff/, '');
  if (name.endsWith('.json')) return readBackup(text);
  if (/\.html?$/.test(name)) return readHtml(text);
  if (name.endsWith('.csv')) return readCsv(text);
  if (text.includes('==========')) return readClippings(text);
  throw new Error('This file type is not supported. Use one of the formats listed here.');
}

async function readMediumArchive(buffer: ArrayBuffer) {
  const pages = await unzip(buffer, name => /(^|\/)highlights\/[^/]+\.html$/i.test(name));
  if (!pages.length) {
    throw new Error('No highlights folder in this zip. Is it the archive Medium emailed you?');
  }
  return pages.flatMap(readHtml);
}
