import type { Metadata } from "next";
import ScanTest from "./ScanTest";

export const metadata: Metadata = { title: "3DQR scan test" };

export default function Page() {
  return (
    <>
      <h1>Scan test</h1>
      <p>
        Show a test code on one screen, and time reading it with the camera of another device. Nothing is sent
        anywhere.
      </p>
      <ScanTest />
    </>
  );
}
