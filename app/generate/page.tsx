import type { Metadata } from "next";
import Generate from "../Generate";

export const metadata: Metadata = { title: "Create · 3DQR" };

export default function Page() {
  return (
    <>
      <h1>Create a code</h1>
      <Generate />
    </>
  );
}
