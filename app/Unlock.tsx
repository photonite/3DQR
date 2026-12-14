"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { type Content, type Locked } from "../lib/color-qr/payload";
import { attempt } from "../lib/color-qr/hidden";
import PasswordField from "./PasswordField";

interface Props {
  id: string;
  locked: Locked;
  /** Why a password already tried did not open it. */
  error?: string;
  onUnlock: (content: Content) => void;
}

/** An encrypted code that was read: it can be opened without reading it again. */
export default function Unlock({ id, locked, error, onUnlock }: Props) {
  const [password, setPassword] = useState("");
  const [failure, setFailure] = useState(error);
  const [busy, setBusy] = useState(false);
  const shown = useRef(false);

  // An answer that arrives after another code has taken this one's place is dropped.
  useEffect(() => {
    shown.current = true;
    return () => {
      shown.current = false;
    };
  }, []);

  async function unlock(event: FormEvent) {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setFailure(undefined);
    const opened = await attempt({ locked }, password).catch(() => ({ locked, error: "Could not unlock this code." }));
    if (!shown.current) return;
    setBusy(false);
    if ("content" in opened) onUnlock(opened.content);
    else setFailure(opened.error);
  }

  return (
    <form id={id} className="locked" onSubmit={unlock}>
      <p>
        <strong>This code is encrypted.</strong>
      </p>
      <PasswordField id={`${id}-key`} label="Password" value={password} onChange={setPassword} />
      {failure && (
        <p role="alert" className="error">
          {failure}
        </p>
      )}
      <button className="primary" disabled={busy || !password}>
        {busy ? "Unlocking…" : "Unlock"}
      </button>
    </form>
  );
}
