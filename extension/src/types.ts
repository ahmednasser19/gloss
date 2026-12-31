export const COLORS = ['yellow', 'pink', 'blue', 'green', 'orange'] as const;
export type Color = (typeof COLORS)[number];

export const COLOR_HEX: Record<Color, string> = {
  yellow: '#ffd83d',
  pink: '#ff8db8',
  blue: '#6fbcff',
  green: '#84d66a',
  orange: '#ffa94d',
};

// A highlight painted on a page. before and after tell apart two places with the same text.
export interface Mark {
  text: string;
  color: Color;
  note: string;
  at: number;
  before: string;
  after: string;
}

// A highlight on its way to the database. The names match capture() in database/setup.sql.
export interface CapturedItem {
  source: {
    kind: 'article' | 'book';
    title: string;
    author?: string;
    url?: string;
    cover?: string;
  };
  text: string;
  note?: string;
  color?: Color;
  location?: string;
  created_at?: number;
  live?: boolean; // done by hand just now, not a bulk import
  deleted?: boolean;
}

export interface Connection {
  u: string; // address
  k: string; // publishable key
  c: string; // connection code
}
