"use client";

import { useEffect, useState } from "react";
import PasswordField from "./PasswordField";
import Read from "./Read";
import Scan from "./Scan";

/** Scanning and uploading, with one password for both. It lives only as long as the page. */
export default function Reading() {
  const [wanted, setWanted] = useState(false);
  const [password, setPassword] = useState("");
  const [insecure, setInsecure] = useState(false);
  const used = wanted ? password : "";

  useEffect(() => setInsecure(!window.isSecureContext), []);

  return (
    <>
      <section className="card">
        <label className="check">
          <input type="checkbox" checked={wanted} onChange={(e) => setWanted(e.target.checked)} />
          Enter a password
        </label>
        {wanted && (
          <>
            <PasswordField id="read-password" label="Password for encrypted codes" value={password} onChange={setPassword} />
            {insecure && <p className="warning">Passwords need a secure address: open this page over HTTPS.</p>}
          </>
        )}
      </section>
      <Scan password={used} />
      <Read password={used} />
    </>
  );
}
