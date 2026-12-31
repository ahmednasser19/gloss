import type { Color } from './lib/text';

export type SourceKind = 'book' | 'article' | 'note';

// What every row has. The names match the columns in database/setup.sql.
interface Row {
  id: string;
  created_at: number;
  updated_at: number;
  deleted: boolean;
  dirty?: 1; // changed on this device and not sent yet
}

export interface Source extends Row {
  title: string;
  author: string;
  kind: SourceKind;
  url: string;
  cover: string;
  collections: string[];
  merged_into: string | null; // the source that took over its highlights
}

export interface Highlight extends Row {
  source_id: string;
  text: string;
  note: string;
  color: Color;
  tags: string[];
  location: string;
  favorite: boolean;
  review_at: number; // 0 = new, -1 = never show in review
  review_step: number;
}

export interface TableRows {
  sources: Source;
  highlights: Highlight;
}
export type TableName = keyof TableRows;

// A highlight on its way into the library, from a file or typed by hand.
export interface NewSource {
  title: string;
  kind?: SourceKind;
  author?: string;
  url?: string;
  cover?: string;
  collections?: string[];
}
export interface NewHighlight {
  id?: string;
  source: NewSource;
  source_id?: string;
  text?: string;
  note?: string;
  color?: string;
  tags?: string[];
  location?: string;
  favorite?: boolean;
  created_at?: number;
}

export interface Session {
  access: string;
  refresh: string;
  exp: number;
  uid: string;
  email: string;
}
