import { Button } from '../../components/Button.jsx';
import { useAccountEmail } from '../../hooks/useAccount.js';
import { useCreateCode } from '../../hooks/useConnectionCodes.js';
import { extensionCode } from '../../lib/supabase.js';
import { CopyRow } from './CopyRow.jsx';
import { ButtonRow, Section, SectionText } from './Section.jsx';

export function ExtensionSection() {
  const email = useAccountEmail();
  const { data: code, mutate: createCode, isPending } = useCreateCode();
  return (
    <Section title="Browser extension">
      <SectionText>
        Saves highlights from any website and Medium, and brings in your Kindle notebook. Create a
        code, then paste it into the extension.
      </SectionText>
      {code ? (
        <CopyRow
          label="Paste this into the extension. It is shown only once."
          value={extensionCode(code)}
        />
      ) : (
        <ButtonRow>
          <Button disabled={!email || isPending} onClick={() => createCode('Browser extension')}>
            Create extension code
          </Button>
        </ButtonRow>
      )}
      {!email && <SectionText>Sign in first to create a code.</SectionText>}
    </Section>
  );
}
