import type { ReactNode } from "react";

// A template is mounted anew for every page, so each one fades in.
export default function Template({ children }: { children: ReactNode }) {
  return <main className="page">{children}</main>;
}
