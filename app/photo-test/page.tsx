import type { Metadata } from "next";
import Link from "next/link";
import PhotoTest from "./PhotoTest";

export const metadata: Metadata = { title: "3DQR photo test" };

export default function Page() {
  return (
    <>
      <h1>Color photo test</h1>
      <p>
        Find out which colors survive being photographed. Photos are processed in your browser and are not
        sent anywhere.
      </p>
      <p>
        To time reading from the live camera, use the <Link href="/scan-test">scan test</Link>.
      </p>
      <PhotoTest />
    </>
  );
}
