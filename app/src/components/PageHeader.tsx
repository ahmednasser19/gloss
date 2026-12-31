import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  children?: ReactNode; // search and filters
}

export function PageHeader({ title, subtitle, children }: PageHeaderProps) {
  return (
    <header className="arrive mb-7 flex flex-wrap items-end gap-x-6 gap-y-4">
      <div>
        <h1
          dir="auto"
          className="font-read text-[34px] leading-[1.12] font-semibold tracking-[-0.015em] text-balance phone:text-[30px]"
        >
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-soft">{subtitle}</p>}
      </div>
      {children && (
        <div className="ms-auto flex flex-wrap items-center gap-2.5 phone:w-full">{children}</div>
      )}
    </header>
  );
}
