const PATHS = {
  shelf: 'M4 4h4v16H4zM8 6h4v14H8zM12.6 6.4l3.8-1 3.6 13.7-3.8 1z',
  review: 'M4 7h12v13H4zM8 7V4h12v13h-4',
  all: 'M4 6h16M4 12h16M4 18h10',
  star: 'M12 4l2.4 5.1 5.6.7-4.1 3.8 1.1 5.5L12 16.4 7 19.1l1.1-5.5L4 9.8l5.6-.7z',
  plus: 'M12 5v14M5 12h14',
  book: 'M6 4h13v16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4 18a2 2 0 0 1 2-2h13',
  article: 'M5 4h14v16H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4',
  file: 'M12 4v11M8 11.5l4 4 4-4M5 16v4h14v-4',
  forward: 'M10 6l6 6-6 6',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20',
  back: 'M14 6l-6 6 6 6',
  copy: 'M9 9h10v11H9zM5 15V4h10',
  note: 'M4 20l1-4L16 5l3 3L8 19z',
  edit: 'M5 6h14M12 6v13M9 19h6',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  share: 'M12 15V4M8 7.5L12 4l4 3.5M6 11H5v9h14v-9h-1',
  folder: 'M4 6h6l2 2h8v11H4z',
  merge: 'M6 4v4a4 4 0 0 0 4 4h8M6 20v-4a4 4 0 0 1 4-4M15 9l3 3-3 3',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
  sound: 'M4 10v4h3l5 4V6L7 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
  stop: 'M7 7h10v10H7z',
  close: 'M6 6l12 12M18 6L6 18',
  dots: 'M5.5 12.7a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4zM12 12.7a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4zM18.5 12.7a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4z',
  tag: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return (
    <svg
      className={`flex-none fill-none stroke-current stroke-[1.6] ${className}`}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Logo() {
  return (
    <svg className="size-6 flex-none" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="13" y="5" width="9" height="3" rx="1" fill="#ffd83d" />
      <rect x="13" y="10.5" width="9" height="3" rx="1" fill="#ff8db8" />
      <rect x="13" y="16" width="9" height="3" rx="1" fill="#6fbcff" />
      <rect x="3" y="2" width="15" height="20" rx="2" fill="var(--accent)" />
    </svg>
  );
}
