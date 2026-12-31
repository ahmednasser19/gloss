// children: buttons.
export function EmptyState({ title, text, children }) {
  return (
    <div className="empty">
      {title && <h2>{title}</h2>}
      <p>{text}</p>
      {children && <div className="row">{children}</div>}
    </div>
  );
}
