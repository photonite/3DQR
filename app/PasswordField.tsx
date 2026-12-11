"use client";

import { useState, type ReactNode } from "react";

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** On one line with what is around it: the label is only read out, and the field names itself. */
  inline?: boolean;
  /** Shown inside the field, at its end. */
  children?: ReactNode;
}

/**
 * A password that can be looked at: a typo would otherwise only show when it is too late.
 * It is a text field masked by the stylesheet, so that password managers do not take it
 * for a sign-in and offer to save or fill it. Where the browser cannot mask a text
 * field, it is a password field after all, rather than showing what is typed.
 */
export default function PasswordField({ id, label, value, onChange, inline, children }: Props) {
  const [shown, setShown] = useState(false);
  // These fields are never rendered on the server: they appear after a click or a reading.
  const maskable = typeof CSS !== "undefined" && CSS.supports("-webkit-text-security", "disc");

  return (
    <div className="password">
      <label htmlFor={id} className={inline ? "hidden-text" : undefined}>
        {label}
      </label>
      <div>
        <div className="field">
          <input
            id={id}
            placeholder={inline ? label : undefined}
            name={id}
            type={shown || maskable ? "text" : "password"}
            className={shown ? undefined : "masked"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            // What 1Password, LastPass, Bitwarden and Dashlane read to leave a field alone.
            data-1p-ignore
            data-lpignore="true"
            data-bwignore
            data-form-type="other"
          />
          {children}
        </div>
        {/* The name stays; "pressed" tells whether it is on. The eye is struck out while the text shows. */}
        <button
          type="button"
          className="eye"
          aria-label="Show password"
          title={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          aria-controls={id}
          onClick={() => setShown(!shown)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
            {shown && <path d="M4 4l16 16" />}
          </svg>
        </button>
      </div>
    </div>
  );
}
