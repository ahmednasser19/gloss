import { useAccountEmail } from '../../hooks/useAccount.js';
import { useCreateCode } from '../../hooks/useConnectionCodes.js';
import { extensionCode } from '../../lib/supabase.js';
import { CopyRow } from './CopyRow.jsx';

export function ExtensionSection() {
  const email = useAccountEmail();
  const { data: code, mutate: createCode, isPending } = useCreateCode();
  return (
    <section>
      <h2>Browser extension</h2>
      <p>
        Saves highlights from any website and Medium, and brings in your Kindle notebook. Create a
        code, then paste it into the extension.
      </p>
      {code ? (
        <CopyRow
          label="Paste this into the extension. It is shown only once."
          value={extensionCode(code)}
        />
      ) : (
        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={!email || isPending}
            onClick={() => createCode('Browser extension')}
          >
            Create extension code
          </button>
        </div>
      )}
      {!email && <p>Sign in first to create a code.</p>}
    </section>
  );
}
