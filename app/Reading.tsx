"use client";

import { useEffect, useRef, useState } from "react";
import Help from "./Help";
import Icon from "./Icon";
import PasswordField from "./PasswordField";
import Read, { type Upload } from "./Read";
import Scan from "./Scan";
import { useDrop } from "./useDrop";

/** Scanning and uploading, with one password for both. It lives only as long as the page. */
export default function Reading() {
  const [wanted, setWanted] = useState(false);
  const [password, setPassword] = useState("");
  const [insecure, setInsecure] = useState(false);
  const used = wanted ? password : "";

  useEffect(() => setInsecure(!window.isSecureContext), []);

  // The whole panel takes a dropped image, not only the upload button.
  const upload = useRef<Upload>(null);
  const drop = useDrop((file) => upload.current?.read(file));

  return (
    <section className="card reading droppable" {...drop}>
      {/* Covers the panel while a file is held over it. */}
      <p className="drop-notice" aria-hidden="true">
        <Icon path="M12 3v12M7 10l5 5 5-5M4 20h16" />
        Drop the image to read it
      </p>
      <div className="ways">
        <Scan password={used} />
        <Read password={used} ref={upload} />
      </div>
      <div className="secret">
        <div className="field-title">
          <label className="check">
            <input type="checkbox" checked={wanted} onChange={(e) => setWanted(e.target.checked)} />
            <Icon path="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
            This code has a password
          </label>
          <Help id="help-locked" label="About codes with a password">
            For codes protected when they were made. Enter the password before scanning or uploading, or unlock the
            result afterwards. It is not saved anywhere.
          </Help>
        </div>
        {wanted && (
          <>
            <PasswordField id="read-key" label="Password for encrypted codes" value={password} onChange={setPassword} />
            {insecure && <p className="warning">Passwords need a secure address: open this page over HTTPS.</p>}
          </>
        )}
      </div>
    </section>
  );
}
