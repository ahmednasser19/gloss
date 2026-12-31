import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { field } from '../../components/classes';
import { useAccountEmail } from '../../hooks/useAccount';
import {
  canRemind,
  readReminder,
  testReminder,
  turnOffReminder,
  turnOnReminder,
} from '../../lib/reminders';
import { errorMessage, showToast } from '../../lib/toast';
import { ButtonRow, Section, SectionText } from './Section';

const EVENING = '20:00';

export function ReminderSection() {
  const email = useAccountEmail();
  return (
    <Section title="Daily reminder">
      <SectionText>
        Get a notification on this device when some of your highlights are ready to review.
      </SectionText>
      {!canRemind() ? (
        <SectionText>
          This works in the installed app. On iPhone and iPad, tap Share, then Add to Home Screen,
          and open Gloss from its icon.
        </SectionText>
      ) : email ? (
        <ReminderForm email={email} />
      ) : (
        <SectionText>Sign in first to turn it on.</SectionText>
      )}
    </Section>
  );
}

function ReminderForm({ email }: { email: string }) {
  const queryClient = useQueryClient();
  const queryKey = ['reminder', email];
  const { data: savedTime, isPending } = useQuery({ queryKey, queryFn: readReminder });
  const [chosenTime, setChosenTime] = useState<string | null>(null);
  const time = chosenTime ?? savedTime ?? EVENING;

  const { mutate: run, isPending: isRunning } = useMutation({
    mutationFn: ({ task }: { task: () => Promise<void>; done: string }) => task(),
    onSuccess: (_result, { done }) => {
      showToast(done);
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: error => showToast(errorMessage(error)),
  });
  const save = () => run({ task: () => turnOnReminder(time), done: `Reminder set for ${time}` });

  return (
    <ButtonRow>
      <div className="w-32">
        <input
          className={field}
          type="time"
          required
          aria-label="Reminder time"
          value={time}
          onChange={event => setChosenTime(event.target.value || EVENING)}
        />
      </div>
      <Button disabled={isPending || isRunning} onClick={save}>
        {savedTime ? 'Save time' : 'Turn on'}
      </Button>
      {savedTime && (
        <>
          <Button
            isQuiet
            disabled={isRunning}
            onClick={() => run({ task: testReminder, done: 'Sent. It should arrive in a moment.' })}
          >
            Send a test
          </Button>
          <Button
            isQuiet
            disabled={isRunning}
            onClick={() => run({ task: turnOffReminder, done: 'Reminder turned off' })}
          >
            Turn off
          </Button>
        </>
      )}
    </ButtonRow>
  );
}
