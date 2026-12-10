import Link from "next/link";
import Generate from "./Generate";
import Read from "./Read";
import Scan from "./Scan";

export default function Home() {
  return (
    <main>
      <h1>3DQR</h1>
      <p>8-color QR codes. Everything is processed in your browser.</p>
      <p>
        <Link href="/photo-test">Color photo test</Link>: which colors survive a camera?
      </p>
      <Scan />
      <Generate />
      <Read />
    </main>
  );
}
