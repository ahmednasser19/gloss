import { copyText } from '../../lib/toast.js';

export function CopyRow({ label, value }) {
  return (
    <div className="copy-row">
      {label}
      <div className="copy">
        <span className="code">{value}</span>
        <button type="button" className="btn quiet" onClick={() => copyText(value)}>
          Copy
        </button>
      </div>
    </div>
  );
}
