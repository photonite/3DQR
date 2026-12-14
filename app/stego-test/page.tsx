import type { Metadata } from "next";
import StegoTest from "./StegoTest";

export const metadata: Metadata = { title: "3DQR stego test" };

export default function Page() {
  return (
    <>
      <h1>Hidden message test</h1>
      <p>
        Make a locked code with a second message hidden in its free space, and read it back with one password.
        The code is always full, with or without a hidden message. The Create page now does this for every protected code, with a room that fits the message; here you choose the room. Everything stays in your browser.
      </p>
      <StegoTest />
    </>
  );
}
