import type { ReactNode } from 'react';

/** "**bold** text" → text with the bold runs highlighted (coach cards and first-time tips). */
export function rich(text: string): ReactNode[] {
  return text.split('**').map((part, i) =>
    i % 2 === 1 ? (
      <b key={i} className="font-semibold text-violet-100">
        {part}
      </b>
    ) : (
      part
    ),
  );
}
