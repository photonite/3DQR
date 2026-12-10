"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  // Corner brackets around a line: scanning.
  { href: "/", label: "Read", icon: "M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 12h10" },
  // Squares and a plus: making a code.
  { href: "/generate", label: "Create", icon: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17.5 14v7M14 17.5h7" },
];

/** A bar at the bottom on phones, links in the header on computers. */
export default function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main">
      {PAGES.map(({ href, label, icon }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={icon} />
          </svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
