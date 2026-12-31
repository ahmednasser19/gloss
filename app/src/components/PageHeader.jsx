// children: search and filters.
export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="top">
      <div>
        <h1 dir="auto">{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="tools">{children}</div>}
    </header>
  );
}
