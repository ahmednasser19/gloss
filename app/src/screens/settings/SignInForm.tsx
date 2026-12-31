import { useMutation } from '@tanstack/react-query';
import type { SubmitEvent } from 'react';
import { Button } from '../../components/Button';
import { field } from '../../components/classes';
import { countUnsynced } from '../../lib/library';
import { signIn, UnsyncedChangesError } from '../../lib/sync';
import { plural, readField } from '../../lib/text';
import { errorMessage, showToast } from '../../lib/toast';
import { SectionText } from './Section';

interface Credentials {
  email: string;
  password: string;
  discardUnsynced: boolean;
}

export function SignInForm() {
  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: ({ email, password, discardUnsynced }: Credentials) =>
      signIn(email, password, { discardUnsynced }),
    onSuccess: () => showToast('Signed in'),
  });
  const wouldDiscard = error instanceof UnsyncedChangesError;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutate({
      email: readField(data, 'email').trim(),
      password: readField(data, 'password'),
      discardUnsynced: wouldDiscard, // the button said so
    });
  };

  return (
    // Typing again takes back the offer to delete anything.
    <form className="mt-4 grid max-w-105 gap-2.5" onSubmit={submit} onChange={reset}>
      <input
        className={field}
        name="email"
        type="email"
        required
        placeholder="Email"
        aria-label="Email"
        autoComplete="username"
      />
      <input
        className={field}
        name="password"
        type="password"
        required
        placeholder="Password"
        aria-label="Password"
        autoComplete="current-password"
      />
      {error && <SectionText isError>{errorText(error)}</SectionText>}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Signing in…' : wouldDiscard ? 'Delete them and sign in' : 'Sign in'}
      </Button>
    </form>
  );
}

function errorText(error: Error) {
  if (error instanceof UnsyncedChangesError) {
    const changes = plural(countUnsynced(), 'change');
    return `This device has ${changes} from another account that never synced. To keep them, sign in to that account first. Pressing the button again deletes them.`;
  }
  if (error instanceof TypeError) {
    return 'Could not reach your project. Check your connection and src/config.ts.';
  }
  return errorMessage(error);
}
