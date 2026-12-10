import Generate from "./Generate";
import Read from "./Read";

export default function Home() {
  return (
    <main>
      <h1>3DQR</h1>
      <p>16-color QR codes. Everything is processed in your browser.</p>
      <Generate />
      <Read />
    </main>
  );
}
