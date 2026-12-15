import { Fragment } from 'react';

/**
 * Safely renders plain text containing inline Markdown backticks (`code`)
 * as styled <code> elements without dangerouslySetInnerHTML.
 */
export function InlineCodeText({ text, className }: { text: string; className?: string }) {
  if (!text.includes('`')) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  const segments = text.split(/(`[^`\n]+`)/g);
  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.length >= 3 && seg.startsWith('`') && seg.endsWith('`')) {
          return (
            <code
              key={idx}
              className="mx-0.5 rounded border border-sky-500/25 bg-slate-950/90 px-1 py-0.5 font-mono text-[0.9em] text-sky-200"
            >
              {seg.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={idx}>{seg}</Fragment>;
      })}
    </span>
  );
}
