import { useEffect, useRef } from 'react';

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
    <form className="edit" ref={ref} onSubmit={submit} onKeyDown={onKeyDown}>
      {field}
      <div className="row">
        <button type="submit" className="btn">
          {saveLabel}
        </button>
        <button type="button" className="btn quiet" onClick={onCancel}>
          Cancel
        </button>
        {children}
      </div>
    </form>
  );
}
