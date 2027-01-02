import { Button } from '../../components/Button';
import { useAccountEmail } from '../../hooks/useAccount';
import { useCreateCode } from '../../hooks/useConnectionCodes';
import { extensionCode } from '../../lib/supabase';
import { CopyRow } from './CopyRow';
import { ButtonRow, Section, SectionText } from './Section';

export const EXTENSION_LABEL = 'Browser extension';

export function ExtensionSection() {
  const email = useAccountEmail();
  const { data: code, mutate: createCode, isPending } = useCreateCode();
  return (
    <Section id="extension" title="Browser extension">
      <SectionText>
        Saves highlights from any website and Medium, and syncs your Kindle notebook every day.
        Create a code, then paste it into the extension.
      </SectionText>
      {code ? (
        <CopyRow
          label="Paste this into the extension. It is shown only once."
          value={extensionCode(code)}
        />
      ) : (
        <ButtonRow>
          <Button disabled={!email || isPending} onClick={() => createCode(EXTENSION_LABEL)}>
            Create extension code
          </Button>
        </ButtonRow>
      )}
      {!email && <SectionText>Sign in first to create a code.</SectionText>}
    </Section>
  );
}
