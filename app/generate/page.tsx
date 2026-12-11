import type { Metadata } from "next";
import Generate from "../Generate";

export const metadata: Metadata = { title: "Create · 3DQR" };

export default function Page() {
  return (
    <div className="centered">
      <h1>Create a code</h1>
      <p className="lead">Turn text or a small file into a color QR code.</p>
      <Generate />
    </div>
  );
}
