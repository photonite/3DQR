import { prepareZXingModule } from "zxing-wasm/reader";

// Must run before the first decode: the library's default is a CDN.
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? `/${path}` : prefix + path),
  },
});
