import { useMutation } from '@tanstack/react-query';
import type { SubmitEvent } from 'react';
import { Button } from '../components/Button';
import { field } from '../components/classes';
import { EmptyState } from '../components/EmptyState';
import { HighlightList } from '../components/HighlightList';
import { PageHeader } from '../components/PageHeader';
import { useAccountEmail } from '../hooks/useAccount';
import { useLibrary } from '../hooks/useLibrary';
import { type Answer, ask } from '../lib/ask';
import { plural, readField } from '../lib/text';
import { errorMessage } from '../lib/toast';

export function AskScreen() {
  const library = useLibrary();
  const email = useAccountEmail();
  const { mutate, data, error, isPending } = useMutation({
    mutationFn: (question: string) => ask(library, question),
  });

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = readField(new FormData(event.currentTarget), 'question').trim();
    if (question) mutate(question);
  };

  if (!email || !library.highlights.length) {
    return (
      <EmptyState
        title="Ask your highlights"
        text={
          email
            ? 'Save a few highlights first. Then you can ask questions about them here.'
            : 'Sign in under Settings first. Then you can ask questions about what you saved.'
        }
      />
    );
  }

  return (
    <div className="max-w-180">
      <PageHeader title="Ask" subtitle="Get answers from your own highlights" />
      <form className="mb-3 flex gap-2.5" onSubmit={submit}>
        <input
          className={field}
          name="question"
          dir="auto"
          required
          maxLength={1000}
          aria-label="Your question"
          placeholder="What did I save about habits?"
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Reading…' : 'Ask'}
        </Button>
      </form>
      <p className="mb-7 text-sm text-soft">
        Your question and highlights are sent to Claude, an AI by Anthropic, only when you press
        Ask.
      </p>
      <div aria-live="polite">
        {isPending && <p className="animate-pulse text-soft">Reading your highlights…</p>}
        {error && !isPending && <p className="text-danger">{errorMessage(error)}</p>}
      </div>
      {data && !isPending && <AnswerView answer={data} total={library.highlights.length} />}
    </div>
  );
}

function AnswerView({ answer, total }: { answer: Answer; total: number }) {
  const { highlightById, sourceById } = useLibrary();
  // Edited or deleted since the answer came.
  const cited = answer.cited.flatMap(({ id }) => highlightById.get(id) ?? []);
  return (
    <>
      <div
        dir="auto"
        className="glass arrive mb-8 rounded-3xl p-6 font-read text-[19px] leading-[1.65] whitespace-pre-line"
      >
        {answer.text}
      </div>
      {answer.searched < total && (
        <p className="mb-6 text-sm text-soft">
          Your library is large, so this used the {plural(answer.searched, 'highlight')} closest to
          your question.
        </p>
      )}
      {cited.length > 0 && (
        <>
          <h2 className="mb-3 text-[19px] font-semibold">From these highlights, in order</h2>
          <HighlightList highlights={cited} sourceById={sourceById} showSource />
        </>
      )}
    </>
  );
}
