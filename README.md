# 3DQR

An experiment in storing more data in a QR code by using color. Three ordinary QR codes are stacked, one per color channel, so each square carries 3 bits (8 colors) instead of 1, and the content is compressed. When one code is not enough, the content can be played as an animation of codes, and a code locked with a password can hide a second message.

Everything runs in the browser. Nothing you enter, upload or scan is sent anywhere.

## Quick start

Requires Node.js 22.12 or later.

```sh
npm install
npm run dev        # http://localhost:3000
npm run dev:phone  # HTTPS on the local network, for scanning with a phone
```

Other commands: `npm test`, `npm run typecheck`, `npm run build`, `npm start` (the production build, over plain HTTP).

## What it does

| Page | What it is for |
|---|---|
| **Read** (`/`) | Scan a code with the camera or upload an image of one. Shows the text, or offers the file. |
| **Create** (`/generate`) | Turn text or a file into a code. Download it as a PNG, show it full screen, protect it with a password, hide a message in it, or make an animation of codes for more data. |
| `/scan-test` | Time how fast and how reliably a phone's camera reads test codes. |
| `/photo-test` | Find out which colors survive being photographed. |
| `/stego-test` | Make and read codes with a hidden message, choosing the room, and compare a secret with a decoy. |

At a glance:

- A single code holds up to 6,983 bytes at error correction M (10,000 bytes of content, before compression, is the most accepted). An animation holds up to 100,000 bytes.
- A password encrypts the content with AES-256-GCM. A second password can lock a hidden message in the code's free space.
- The format is its own: ordinary QR readers do not read it.

## Documentation

- [User guide](docs/user-guide.md): creating and reading codes, files and size, passwords, animations, the hidden message.
- [Phone testing](docs/phone-testing.md): scanning with a phone, the scan test, the color photo test, what has been measured.
- [Format](docs/format.md): how a code is built, the framing, the flags, the animation and the hidden message in bytes.
- [Development](docs/development.md): the code map, tests, the OpenSpec workflow, and what the folders hold.

## Limits

- The whole code and the color strip above it must be in the picture, and the three square corner patterns must be seen. There is no way to mark corners by hand when scanning.
- Scanning with a phone needs the development server over HTTPS (`npm run dev:phone`); the production server has no HTTPS.
- Reading has been designed around a screen. Printed codes are untested.
- A code, or an animation, holds one file at most. There are no folders.
- Codes of 169 squares per side have never been read in phone tests, so the practical size is smaller.
- The hidden message is hidden among this app's protected codes, not among all QR codes. See the [user guide](docs/user-guide.md#a-hidden-message).

## License

[MIT](LICENSE). The decoder, `zxing-wasm`, and the other dependencies keep their own licenses.
