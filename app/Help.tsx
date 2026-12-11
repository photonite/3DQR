import type { ReactNode } from "react";

/**
 * A "?" that explains what is beside it. The browser's popover opens by tap, click or
 * keyboard, and closes with Escape or a tap elsewhere: a tooltip would need a mouse.
 */
export default function Help({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <>
      <button type="button" className="help" popoverTarget={id} aria-label={label}>
        ?
      </button>
      <div id={id} popover="auto" className="explanation">
        {children}
      </div>
    </>
  );
}
