import type { ReactNode } from 'react';
import { Button } from '../../components/Button';
import { quietButton, textLink } from '../../components/classes';
import { CONFIG } from '../../config';
import { useAccountEmail } from '../../hooks/useAccount';
import { useConnectionCodes, useCreateCode, useDeleteCode } from '../../hooks/useConnectionCodes';
import { copyText } from '../../lib/toast';
import { ManualShortcutSteps } from './ManualShortcutSteps';
import { ButtonRow, Section, SectionText } from './Section';

const LABEL = 'iPhone and iPad shortcut';

export function ShortcutSection() {
  const email = useAccountEmail();
  const { data: code, mutate: createCode, isPending } = useCreateCode();
  return (
    <Section title="iPhone and iPad">
      <SectionText>Select text in any app, tap Share, and save it here.</SectionText>
      {!code && (
        <ButtonRow>
          <Button disabled={!email || isPending} onClick={() => createCode(LABEL)}>
            Set up the shortcut
          </Button>
        </ButtonRow>
      )}
      {code && CONFIG.shortcut && <ShortcutSteps code={code} />}
      {code && !CONFIG.shortcut && <ManualShortcutSteps code={code} />}
      {!email && <SectionText>Sign in first to set it up.</SectionText>}
      {email && <ConnectionList />}
    </Section>
  );
}

function ShortcutSteps({ code }: { code: string }) {
  return (
    <ol className="mt-4 grid gap-4">
      <Step number={1} text="Copy your code. It is shown only this once.">
        <Button onClick={() => copyText(code, 'Code copied')}>Copy my code</Button>
      </Step>
      <Step number={2} text="Add the shortcut, and paste the code when it asks.">
        <a className={quietButton} href={CONFIG.shortcut} target="_blank" rel="noopener">
          Add the shortcut
        </a>
      </Step>
      <Step number={3} text="Try it: select text in any app, tap Share, then Save to Gloss.">
        <FirstSave />
      </Step>
    </ol>
  );
}

function Step({ number, text, children }: { number: number; text: string; children: ReactNode }) {
  return (
    <li className="flex gap-3.5">
      <span className="grid size-7 flex-none place-items-center rounded-full bg-hover text-sm font-semibold">
        {number}
      </span>
      <div className="grid justify-items-start gap-2.5">
        <p className="pt-0.5">{text}</p>
        {children}
      </div>
    </li>
  );
}

// Looks again every few seconds, until something arrives with the new code.
function FirstSave() {
  const { data: connections = [] } = useConnectionCodes({ isWaiting: true });
  const newest = connections.find(connection => connection.label === LABEL);
  return (
    <p role="status" className={newest?.last_used_at ? 'font-semibold text-accent' : 'text-soft'}>
      {newest?.last_used_at ? 'It works ✓' : 'Waiting for your first save…'}
    </p>
  );
}

const showDate = (date: string) => new Date(date).toLocaleDateString();
const showTime = (date: string) =>
  new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// Every connected extension and shortcut, newest first.
function ConnectionList() {
  const { data: connections = [] } = useConnectionCodes();
  const { mutate: disconnect, isPending } = useDeleteCode();
  return (
    <ul className="mt-3.5">
      {connections.map(({ code_hash, label, created_at, last_used_at }) => (
        <li key={code_hash} className="flex items-center gap-3 py-1.5">
          <span>
            {label}, added {showDate(created_at)}
            {last_used_at && (
              <span className="block text-sm text-soft">Last save: {showTime(last_used_at)}</span>
            )}
          </span>
          <button
            type="button"
            className={`ms-auto ${textLink} text-danger`}
            disabled={isPending}
            onClick={() => disconnect(code_hash)}
          >
            Disconnect
          </button>
        </li>
      ))}
    </ul>
  );
}
