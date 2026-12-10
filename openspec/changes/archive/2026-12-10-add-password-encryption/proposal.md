## Why

Anyone who sees a code, or has a photo of it, can read what is in it. Some content should be readable only by someone who knows a password.

## What Changes

- The Create page gets an optional checkbox to protect a code with a password, for text and files, with a measure of the password's strength. Weak passwords are warned about, not refused.
- The content and any file name are encrypted in the code.
- The Read page gets a checkbox to enter a password, used by camera scanning and uploading.
- Without the right password, an encrypted code shows only that it is encrypted, with a field to unlock it without reading it again.
- An encrypted picture can be previewed over its code when the password was entered before scanning.
- The password is never stored or sent, and there is no recovery.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-codec`: content can be encrypted with a password, which takes some of the capacity.
- `color-qr-web-ui`: protecting a code, measuring the password, and reading protected codes.
- `color-qr-camera-scan`: scanning and previewing protected codes.

## Impact

- `lib/color-qr` (packing and reading), the Create and Read pages, the scanner and its result.
- New dependency for measuring password strength; encryption uses the browser's own cryptography.
- Encryption needs a secure address (HTTPS or the same machine).
- Earlier codes read as before. An earlier copy of the app says it does not know the option.
