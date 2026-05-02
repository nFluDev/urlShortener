'use client';

import { ThemeToggle } from './theme-toggle';

export function GlobalCorner() {
  return (
    <div className="fixed top-4 right-4 z-[200]">
      <ThemeToggle />
    </div>
  );
}
