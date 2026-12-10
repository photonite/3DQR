"use client";

import { useState } from "react";

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** A password that can be looked at: a typo would otherwise only show when it is too late. */
export default function PasswordField({ id, label, value, onChange }: Props) {
  const [shown, setShown] = useState(false);

  return (
    <div className="password">
      <label htmlFor={id}>{label}</label>
      <div>
        <input
          id={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <button type="button" aria-pressed={shown} aria-controls={id} onClick={() => setShown(!shown)}>
          {shown ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
