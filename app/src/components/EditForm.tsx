import { useEffect, useRef } from 'react';
import { Button } from './Button.jsx';

// A small form inside a highlight. Ctrl+Enter (or Cmd+Enter) saves and Escape cancels.
// field: the input. children: extra controls after the buttons.
export function EditForm({ field, saveLabel, onSave, onCancel, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const input = ref.current.querySelector('textarea, input');
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, []);

  const submit = event => {
    event.preventDefault();
    onSave(new FormData(event.currentTarget));
  };

  const onKeyDown = event => {
    if (event.key === 'Escape') onCancel();
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) ref.current.requestSubmit();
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
