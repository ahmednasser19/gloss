import { useAccountEmail } from '../../hooks/useAccount.js';
import {
  useConnectionCodes,
  useCreateCode,
  useDeleteCode,
} from '../../hooks/useConnectionCodes.js';
import { shortcutDetails } from '../../lib/supabase.js';
import { CopyRow } from './CopyRow.jsx';

export function ShortcutSection() {
  const email = useAccountEmail();
  const { data: code, mutate: createCode, isPending } = useCreateCode();
  return (
    <section>
      <h2>iPhone and iPad</h2>
      <p>Add a shortcut to the Share menu, so you can select text in any app and save it here.</p>
      {code ? (
        <ShortcutSteps details={shortcutDetails(code)} />
      ) : (
        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={!email || isPending}
            onClick={() => createCode('iPhone and iPad shortcut')}
          >
            Set up the shortcut
          </button>
        </div>
      )}
      {email && <ConnectionList />}
    </section>
  );
}

function ShortcutSteps({ details }) {
  return (
    <>
      <ol>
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
    <ul className="list">
      {connections.map(connection => (
        <li key={connection.code_hash}>
          <span>
            {connection.label}, added {new Date(connection.created_at).toLocaleDateString()}
          </span>
          <button
            type="button"
            className="link bad"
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
