// What was read: text, or the size of data that is not text.

export type Content = { text: string } | { binarySize: number };

export function toContent(data: Uint8Array): Content {
  try {
    return { text: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data) };
  } catch {
    return { binarySize: data.length };
  }
}

export default function Output({ id, content }: { id: string; content: Content }) {
  if ("binarySize" in content) {
    return <p id={id}>The content is binary data, {content.binarySize.toLocaleString("en-US")} bytes.</p>;
  }
  return (
    <>
      <label htmlFor={id}>Decoded text</label>
      <textarea id={id} rows={6} readOnly value={content.text} />
    </>
  );
}
