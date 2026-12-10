// Serves the development app over HTTPS on the local network, so that a phone
// can use its camera. The certificate is self-signed: the phone warns once.

import { execFileSync, spawn } from "node:child_process";
import { X509Certificate } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { networkInterfaces } from "node:os";

const isPrivate = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);

/** This machine's address on the local network; set PHONE_HOST to choose another. */
function address() {
  if (process.env.PHONE_HOST) return process.env.PHONE_HOST;
  const found = Object.entries(networkInterfaces())
    .flatMap(([name, list]) => list.map((entry) => ({ name, ...entry })))
    .filter((entry) => entry.family === "IPv4" && !entry.internal && isPrivate(entry.address))
    // Wi-Fi and Ethernet before virtual interfaces.
    .sort((a, b) => Number(/^(en|eth|wl)/.test(b.name)) - Number(/^(en|eth|wl)/.test(a.name)) || a.name.localeCompare(b.name));
  if (!found.length) throw new Error("No local network address found. Connect to Wi-Fi, or set PHONE_HOST.");
  return found[0].address;
}

const host = address();
const key = "certificates/phone-key.pem";
const cert = "certificates/phone.pem";

const usable = existsSync(key) && existsSync(cert) && (() => {
  const current = new X509Certificate(readFileSync(cert));
  return current.checkIP(host) !== undefined && new Date(current.validTo) > new Date();
})();

if (!usable) {
  mkdirSync("certificates", { recursive: true });
  execFileSync(
    "openssl",
    [
      "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "365",
      "-keyout", key, "-out", cert,
      "-subj", "/CN=3DQR development",
      "-addext", `subjectAltName=IP:${host}`,
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
}

const args = process.argv.slice(2);
const flag = args.findIndex((a) => a === "-p" || a === "--port");
const port = flag >= 0 ? args[flag + 1] : (process.env.PORT ?? "3000");
console.log(`\nOn your phone, on the same Wi-Fi, open https://${host}:${port}`);
console.log("Accept the certificate warning (Advanced, then proceed).");
console.log("Anyone on this network can open the app while this runs.\n");

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const server = spawn(
  process.execPath,
  [next, "dev", "-H", host, "--experimental-https", "--experimental-https-key", key, "--experimental-https-cert", cert, ...args],
  { stdio: "inherit" },
);
server.on("exit", (code) => process.exit(code ?? 0));
