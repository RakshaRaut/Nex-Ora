import type { ReactNode } from 'react';

export function ApiDataNotice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="mb-4 rounded-xl border border-info/20 bg-info-bg px-3.5 py-2.5 text-[12px] leading-relaxed text-info">
      {children}
    </p>
  );
}
