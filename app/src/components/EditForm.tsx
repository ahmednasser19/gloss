import { type KeyboardEvent, type ReactNode, type SubmitEvent, useEffect, useRef } from 'react';
import { Button } from './Button';

interface EditFormProps {
  field: ReactNode; // the input
  saveLabel: string;
  onSave: (data: FormData) => void;
  onCancel: () => void;
  children?: ReactNode; // extra controls after the buttons
}

// A small form inside a highlight. Ctrl+Enter (or Cmd+Enter) saves and Escape cancels.
export function EditForm({ field, saveLabel, onSave, onCancel, children }: EditFormProps) {
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const input = ref.current?.querySelector<HTMLTextAreaElement | HTMLInputElement>(
      'textarea, input',
    );
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }, []);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(new FormData(event.currentTarget));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onCancel();
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) ref.current?.requestSubmit();
  };

  return (
    <form className="mt-3 grid gap-2.5" ref={ref} onSubmit={submit} onKeyDown={onKeyDown}>
      {field}
      <div className="flex flex-wrap items-center gap-2.5">
        <Button type="submit">{saveLabel}</Button>
        <Button isQuiet onClick={onCancel}>
          Cancel
        </Button>
        {children}
      </div>
    </form>
  );
}
