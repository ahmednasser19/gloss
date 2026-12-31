// children: buttons.
export function EmptyState({ title, text, children }) {
  return (
    <div className="arrive max-w-130 py-[6vh]">
      {title && <h2 className="mb-2 font-read text-[25px] leading-tight font-semibold">{title}</h2>}
      <p className="text-soft">{text}</p>
      {children && <div className="mt-5.5 flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}
