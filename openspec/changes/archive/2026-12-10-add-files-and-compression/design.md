# Design

## Context

`lib/color-qr` frames bytes with a 9-byte header (format version 2), splits them over three QR codes and, when reading, returns the bytes. Finding and sampling a code does not depend on what the bytes mean, and versions 2 and 3 look alike. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- One place that turns content into stored bytes and back, used by upload, photo and camera reading alike.

**Non-Goals:**
- A choice of compression method, or compression settings in the UI.

## Decisions

### Header
`"CQ"`, version 3 (1 byte), flags (1), stored length (2), CRC-32 of the stored bytes (4). Flag 1: compressed. Flag 2: a file. Unknown flags are rejected as an unsupported version. All new codes are version 3; writing version 2 for plain text was considered, but keeps a second writing path only to serve older copies of this app.

### Content
For a file the content is name length (1 byte), UTF-8 name, file bytes; for anything else just the bytes. Compression applies to the whole of it. Only the name is kept: the operating system infers the type from it.

### Compression
`deflate-raw` through `CompressionStream`, present in browsers and Node, so no dependency. It is used only when the result is smaller. Unpacking stops as soon as the output passes 10,000,000 bytes.

### Where it lives
A new `payload` module packs content into flags and stored bytes, and unpacks them. `frame` and `encode` stay synchronous and take packed content; reading calls the unpacking at its end, so `decode` and `readFromCorners` return the bytes and an optional name. Packing happens on the page, where the sizes are needed as the user types; unpacking happens in the reading worker.

### Receiving a file
Downloaded from a `Blob` typed `application/octet-stream`. Text is previewed in a read-only text box, at most 100,000 characters of it. Names are cleaned on reading as well as on writing, since a code may come from anywhere.

### Scanning warning
Based on squares per side, not bytes, so that it holds at every error correction level. 89 is the largest code the user's phone has read; at level M that is about 1,600 stored bytes.

## Risks / Trade-offs

- [Codes of the new version fail in an older copy of the app] → it reports an unsupported version; nothing is hosted, so there is only one copy.
- [A code from someone else carries a harmful file] → never opened or rendered by the app; the user decides whether to download it.
- [The stored size lags behind fast typing] → a newer result replaces an older one, and generating packs the current content itself.

## Phone result

The user scanned a 2,731-byte file on their phone on 2026-12-10, stored in 2,706 bytes at level M (113 squares per side). It was not easy to scan but was read correctly. This is the largest code the phone has read. The warning stays at more than 89 squares: above that, scanning works but takes effort, which is what it says.
