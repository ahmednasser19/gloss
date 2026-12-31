// "Doe, Jane; Roe, Sam" becomes "Jane Doe, Sam Roe".
export const readableAuthors = (authors: string) =>
  authors
    .split(';')
    .map(name => {
      const parts = name.split(',').map(part => part.trim());
      return parts.length === 2 ? `${parts[1]} ${parts[0]}` : name.trim();
    })
    .join(', ');

// Milliseconds, or undefined when the date cannot be read.
export const parseDate = (text = '') => Date.parse(text) || undefined;
