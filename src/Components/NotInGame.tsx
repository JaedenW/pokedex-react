import type { ReactNode } from 'react';

/** Says that the game being read lacks what a page is about. */
export default function NotInGame({ children }: { children: ReactNode }) {
  return <p className="mb-4 frame px-5 py-3 t-body">{children}</p>;
}
