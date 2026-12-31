// One glass panel in Settings.
export function Section({ id, title, children }) {
  return (
    <section id={id} className="glass arrive mb-4 rounded-[20px] p-6 phone:px-4.5 phone:py-5">
      <h2 className="text-[19px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function SectionText({ isError = false, children }) {
  return <p className={`mt-2 max-w-[62ch] ${isError ? 'text-danger' : 'text-soft'}`}>{children}</p>;
}

export function ButtonRow({ children }) {
  return <div className="mt-4 flex flex-wrap items-center gap-2.5">{children}</div>;
}
