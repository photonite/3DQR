# Development

## Commands

```sh
npm run dev        # http://localhost:3000
npm run dev:phone  # HTTPS on the local network, for scanning with a phone
npm test           # the tests (vitest)
npm run typecheck  # tsc --noEmit
npm run build      # production build
npm start          # serve the production build
```

`dev` and `build` first copy the decoder's WebAssembly file to `public/` (`scripts/copy-wasm.mjs`); `public/zxing_reader.wasm` is ignored by git. Next.js here is a newer version than most documentation covers: read the guide in `node_modules/next/dist/docs/` before changing how pages or routes are written (see `AGENTS.md`).

## Code map

```
lib/color-qr/     the codec
  format.ts       frame, split, capacity, error type
  payload.ts      what a code carries: files, compression, flags, encryption
  crypto.ts       AES-GCM and PBKDF2
  encode.ts       image of a code (QR layers -> colored squares)
  decode.ts       decode an image as generated, any format version
  read.ts         reading by sampling from marker positions (older reader)
  channels.ts     reading one camera channel at a time (the scanner's reader)
  locate.ts       finding a code by its finder patterns
  scan.ts         what the scanner does with a series of camera frames
  series.ts       animation: blocks, frames, collecting them
  gif.ts          the animation as a GIF
  hidden.ts       the tail: sealing a hidden message, a decoy, opening with one password
  fill.ts         the size of the tail for a QR version, and the code with a filled tail
lib/vision/       sampling, alignment, layout and color helpers
lib/color-test/   the color photo test
app/              pages (Read /, Create /generate, tests) and their components
app/reader.ts     the page's side of the background reader (a web worker)
app/reader.worker.ts
test/             vitest tests, fixtures and helpers
scripts/          dev-phone.mjs, copy-wasm.mjs
openspec/         specs and change history
```

The reader runs in a worker so that scanning does not block the page; its logic is in `lib/color-qr/scan.ts` so that it can be tested.

## Tests

`npm test` covers the codec (framing, round trips at each level, encryption, the hidden message, animations), reading photographed codes, locating by finder patterns, the scanner over a series of frames, the GIF writer, and the test-run log. Tests that photograph use simulated camera effects in `test/photo.ts`. Run `npm run typecheck` as well. A browser check of the pages is done by hand or with a script against a production build (`npm run build`, then `npm start`).

## OpenSpec

Changes follow a short workflow, kept in `openspec/`:

1. **Explore**: think a problem through, nothing is written.
2. **Propose**: a change folder with a proposal, specs, a design and tasks.
3. **Apply**: do the tasks, ticking each when its check passes.
4. **Archive**: merge the change's specs into `openspec/specs/` and move the change to `openspec/changes/archive/`.

`openspec/specs/` holds what the app does, one folder per capability (codec, web UI, camera scan, photo reading, animation, hidden message, the two test pages). `openspec/changes/archive/` holds the history of how it got there, dated.

## Folders

| Folder | What it holds |
|---|---|
| `certificates/` | The self-signed key and certificate for `dev:phone`. Private, ignored by git. |
| `logs/` | `test-runs.jsonl`, the runs kept by the development server's scan test. Ignored by git. |
| `photos/` | Test photos of codes on screens. Can show screen contents and location, so ignored by git. |
| `reports/` | Reports downloaded from the color photo test. Ignored by git. |
| `public/` | Icons and the decoder's WebAssembly file (copied on `dev` and `build`). |

## Privacy

Nothing a user enters, uploads or scans leaves the browser. The one network call the app makes is the development-only `POST /api/test-runs` of the scan test, to the same server, with timings and no content; a production build answers it with 404.
