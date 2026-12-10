import type { Metadata } from "next";
import Link from "next/link";
import PhotoTest from "./PhotoTest";

export const metadata: Metadata = { title: "3DQR photo test" };

export default function Page() {
  return (
    <main>
      <p>
        <Link href="/">Back to 3DQR</Link>
      </p>
      <h1>Color photo test</h1>
      <p>
        Find out which of the 16 colors survive being photographed. Photos are processed in your browser and are not
        sent anywhere.
      </p>
      <PhotoTest />
    </main>
  );
}
