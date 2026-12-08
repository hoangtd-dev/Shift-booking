export const Warning = ({ children }) => (
  <div className="mb-3.5 rounded-[10px] border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-warn">{children}</div>
);

export const Collapsible = ({ summary, children }) => (
  <details className="my-3">
    <summary className="text-muted hover:text-ink">{summary}</summary>
    <ul className="mt-2 list-disc pl-6">{children}</ul>
  </details>
);

export const Toolbar = ({ children }) => <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">{children}</div>;
