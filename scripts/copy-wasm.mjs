// Serves the decoder's WASM file from this app instead of the default CDN.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const source = createRequire(import.meta.url).resolve("zxing-wasm/reader/zxing_reader.wasm");
mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
copyFileSync(source, new URL("../public/zxing_reader.wasm", import.meta.url));
