import { Link } from '@tanstack/react-router';
import { quietButton } from '../components/classes';
import { Icon, type IconName } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { useAccountEmail } from '../hooks/useAccount';
import { useConnectionCodes } from '../hooks/useConnectionCodes';
import { useLibrary } from '../hooks/useLibrary';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { openAddDialog } from '../lib/addDialog';
import { newestFrom, showAge } from '../lib/origins';
import { EXTENSION_LABEL } from './settings/ExtensionSection';
import { SHORTCUT_LABEL } from './settings/ShortcutSection';

// The extension sees the end of this address and starts by itself: extension/src/kindle/index.ts.
const KINDLE_SYNC = 'https://read.amazon.com/notebook#gloss-sync';

const ROW = 'glass arrive flex min-h-20 w-full items-center gap-4 rounded-[20px] p-4 text-start';
const PRESSABLE = `${ROW} transition duration-200 ease-spring active:scale-98`;

// Phones and tablets have no extension, but their keyboards can listen and scan.
const useIsTouch = () => useMediaQuery('(hover: none) and (pointer: coarse)');

export function AddScreen() {
  const isTouch = useIsTouch();
  return (
    <div className="max-w-170">
      <PageHeader title="Add & Sync" />
      <div className="grid gap-3">
        <KindleRow />
        <MediumRow />
        <Link to="/settings" hash="import" className={PRESSABLE}>
          <RowText icon="file" title="Import a file" text="Kindle, Medium or Readwise" />
          <Icon name="forward" className="size-5 text-soft" />
        </Link>
      </div>
      <h2 className="mt-9 mb-3 px-1 font-semibold text-soft">Add one yourself</h2>
      <button type="button" className={PRESSABLE} onClick={openAddDialog}>
        <RowText
          icon="edit"
          title="Add a highlight"
          text={isTouch ? 'Type, speak or scan' : 'Type or paste a passage'}
        />
        <Icon name="forward" className="size-5 text-soft" />
      </button>
    </div>
  );
}

function KindleRow() {
  const { isReady, hasExtension } = useConnections();
  const newest = newestFrom('kindle', useLibrary());
  const isTouch = useIsTouch();
  const waiting = isTouch
    ? 'Press Sync now here on your computer once. After that it syncs every day.'
    : 'Press Sync now once. After that it syncs every day.';
  const text = newest ? `Last highlight ${showAge(newest)}` : waiting;

  return (
    <div className={ROW}>
      <RowText
        icon="book"
        title="Kindle"
        text={isReady && !hasExtension ? 'Syncs from your computer' : text}
      />
      {isReady && !hasExtension && <ConnectLink to="extension" name="Kindle" />}
      {hasExtension && !isTouch && (
        <a className={quietButton} href={KINDLE_SYNC} target="_blank" rel="noopener">
          Sync now
        </a>
      )}
    </div>
  );
}

function MediumRow() {
  const { isReady, hasExtension, hasShortcut } = useConnections();
  const newest = newestFrom('medium', useLibrary());
  const isConnected = hasExtension || hasShortcut;
  const text = newest ? `Last highlight ${showAge(newest)}` : 'Save with the Share button';
  return (
    <div className={ROW}>
      <RowText icon="article" title="Medium" text={text} />
      {isReady && !isConnected && <ConnectLink to="shortcut" name="Medium" />}
      {isConnected && <span className="text-sm font-semibold text-accent">Connected</span>}
    </div>
  );
}

// isReady: false while loading or offline, when it is not known what is connected.
function useConnections() {
  const email = useAccountEmail();
  const { data } = useConnectionCodes();
  const has = (label: string) => data?.some(connection => connection.label === label) ?? false;
  return {
    isReady: !email || data !== undefined,
    hasExtension: has(EXTENSION_LABEL),
    hasShortcut: has(SHORTCUT_LABEL),
  };
}

function ConnectLink({ to, name }: { to: 'extension' | 'shortcut'; name: string }) {
  return (
    <Link to="/settings" hash={to} className={quietButton} aria-label={`Connect ${name}`}>
      Connect
    </Link>
  );
}

function RowText({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <>
      <span className="grid size-11 flex-none place-items-center rounded-xl bg-hover text-accent">
        <Icon name={icon} />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block font-semibold">{title}</b>
        <span className="text-soft">{text}</span>
      </span>
    </>
  );
}
