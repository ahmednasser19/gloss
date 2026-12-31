import { Button } from '../../components/Button';
import { textLink } from '../../components/classes';
import { useAccountEmail } from '../../hooks/useAccount';
import { useConnectionCodes, useCreateCode, useDeleteCode } from '../../hooks/useConnectionCodes';
import { shortcutDetails } from '../../lib/supabase';
import { CopyRow } from './CopyRow';
import { ButtonRow, Section, SectionText } from './Section';

export function ShortcutSection() {
  const email = useAccountEmail();
  const { data: code, mutate: createCode, isPending } = useCreateCode();
  return (
    <Section title="iPhone and iPad">
      <SectionText>
        Add a shortcut to the Share menu, so you can select text in any app and save it here.
      </SectionText>
      {code ? (
        <ShortcutSteps details={shortcutDetails(code)} />
      ) : (
        <ButtonRow>
          <Button
            disabled={!email || isPending}
            onClick={() => createCode('iPhone and iPad shortcut')}
          >
            Set up the shortcut
          </Button>
        </ButtonRow>
      )}
      {email && <ConnectionList />}
    </Section>
  );
}

function ShortcutSteps({ details }: { details: ReturnType<typeof shortcutDetails> }) {
  return (
    <>
      <ol className="mt-3 grid max-w-[62ch] list-decimal gap-1.75 ps-5 text-soft [&_code]:rounded-md [&_code]:bg-hover [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-sm [&_code]:text-ink">
        <li>
          In the Shortcuts app, make a new shortcut named “Save to Gloss”. In its details, turn on{' '}
          <b>Show in Share Sheet</b> and accept only <b>Text</b>.
        </li>
        <li>
          Add the action <b>Get Contents of URL</b>, paste the address below, and set Method to{' '}
          <b>POST</b>.
        </li>
        <li>
          Under Headers, add <code>apikey</code> with the key below.
        </li>
        <li>
          Under Request Body choose <b>JSON</b> and add two text fields: <code>p_code</code> with
          the code below, and <code>p_text</code> set to <b>Shortcut Input</b>.
        </li>
        <li>Select text in any app, tap Share, then Save to Gloss.</li>
      </ol>
      <CopyRow label="Address" value={details.url} />
      <CopyRow label="apikey" value={details.key} />
      <CopyRow label="p_code (shown only once)" value={details.code} />
    </>
  );
}

// Every connected extension and shortcut.
function ConnectionList() {
  const { data: connections = [] } = useConnectionCodes();
  const { mutate: disconnect, isPending } = useDeleteCode();
  return (
    <ul className="mt-3.5">
      {connections.map(connection => (
        <li key={connection.code_hash} className="flex items-center gap-3 py-1.5">
          <span>
            {connection.label}, added {new Date(connection.created_at).toLocaleDateString()}
          </span>
          <button
            type="button"
            className={`ms-auto ${textLink} text-danger`}
            disabled={isPending}
            onClick={() => disconnect(connection.code_hash)}
          >
            Disconnect
          </button>
        </li>
      ))}
    </ul>
  );
}
