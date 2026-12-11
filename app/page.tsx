import Reading from "./Reading";

export default function Home() {
  return (
    // In the middle of the screen until there is more to show than fits there.
    <div className="centered">
      <h1>Read a code</h1>
      <p className="lead">Scan or upload a color QR code. It is read on your device.</p>
      <Reading />
    </div>
  );
}
