import { Button } from '../../components/Button.jsx';
import { copyText } from '../../lib/toast.js';

export function CopyRow({ label, value }) {
  return (
    <div className="mt-3">
      {label}
      <div className="mt-2 flex items-center gap-2">
        <span className="max-h-22 flex-1 overflow-auto rounded-lg bg-hover px-3 py-2.25 font-mono text-sm wrap-anywhere">
          {value}
        </span>
        <Button isQuiet onClick={() => copyText(value)}>
          Copy
        </Button>
      </div>
    </div>
  );
}
