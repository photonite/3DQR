"use client";

import { useEffect, useState } from "react";

const KEY = "theme";

/** Runs in the head, so that a chosen theme is in place before anything is painted. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

const CHOICES = [
  { value: "system", label: "Same as device", icon: "M3 4h18v12H3zM8 20h8M12 16v4" },
  {
    value: "light",
    label: "Light",
    icon: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  },
  { value: "dark", label: "Dark", icon: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" },
];

export default function ThemeSwitch() {
  const [theme, setTheme] = useState("system");

  // Only the browser knows the stored choice; the server renders "system".
  useEffect(() => setTheme(document.documentElement.dataset.theme ?? "system"), []);

  function choose(next: string) {
    setTheme(next);
    if (next === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    try {
      if (next === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch {
      // Storage can be blocked: the choice then lasts until the page is closed.
    }
  }

  return (
    <fieldset className="theme">
      <legend>Theme</legend>
      {CHOICES.map(({ value, label, icon }) => (
        <label key={value} title={label}>
          <input type="radio" name="theme" value={value} checked={theme === value} onChange={() => choose(value)} />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={icon} />
          </svg>
          <span className="hidden-text">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
