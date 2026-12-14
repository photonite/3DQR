# Format (version 4)

How a code is built, in bytes. The code is in [lib/color-qr](../lib/color-qr).

## The image

Three ordinary QR codes of the same version and error correction level are stacked. A square's value is `layer0 + 2*layer1 + 4*layer2` (dark = 1) and picks one of white, yellow, cyan, lime, magenta, red, blue or black ([palette.ts](../lib/color-qr/palette.ts)). Where the layers agree, as in the finder patterns, the result is black and white.

The image also carries a strip of the 8 colors, above the grid, which the reader compares against. There are no corner markers: the reader finds the code by the finder patterns of its layers. The white around the grid is only 2 squares wide (the QR standard names 4, and the decoder copes with less), so the grid takes most of the picture, about 97% of its width at 121 squares. Each square is a whole number of pixels. Codes of versions 2 and 3, which have four corner markers, are found the same way and the markers are ignored.

On the screen the channels are read one at a time: each layer darkens one camera channel (yellow darkens blue, cyan red, magenta green), so after the colors are corrected against the strip, a channel is an ordinary black-and-white QR code.

## The frame

The data is framed as:

| Bytes | Content |
|---|---|
| 2 | `"CQ"` |
| 1 | format version (4) |
| 1 | flags |
| 2 | length of the stored bytes |
| 4 | CRC-32 of the stored bytes |
| n | stored bytes |
| m | tail (see below), if any |

Flags are bits: 1 = compressed with deflate, 2 = a file, 4 = encrypted, 8 = a part of an animation. For a file, the content before compression is the name's length (1 byte), the name in UTF-8 and the file.

The frame is zero-padded to a multiple of 3 and cut into three equal parts, one per layer, each a byte-mode QR code. Readers stop at the length in the header: whatever follows the stored bytes is ignored, which is what the tail uses, and why older readers still read newer codes.

## Encryption

The stored bytes of an encrypted code are `salt (16)`, `IV (12)`, then the AES-256-GCM ciphertext and its tag (16). The key comes from PBKDF2-SHA-256 with 600,000 rounds. The flags are authenticated with the content, so they cannot be altered unnoticed. A code takes 44 bytes for this.

## The tail and the hidden message

For a protected code made by the Create page, the tail fills each layer to the last byte of its QR version. It is one block that has the same layout as the encrypted content: `salt (16)`, `IV (12)`, the AES-256-GCM ciphertext and its tag, with the key from the second password and the code's flags as authenticated data. Inside the ciphertext: the flags of the hidden content (1), the length of its stored bytes (2), the stored bytes, and zeros to the end. The zeros are encrypted with the rest, so nothing marks where the message ends. A code with no hidden message has random bytes of the same length in the tail, so the two cannot be told apart by their bytes.

Reading tries the password on the public content, and if that fails, on the tail. A tail that is too short is a code with no hidden message: the attempt is made on made-up bytes all the same, so the time does not tell.

## An animation

Content over one code is stored, packed as usual, as blocks of 1,485 bytes. Each code of the animation holds one frame: a random half of the blocks, combined by XOR, chosen from a seed, with a header of 17 bytes (series id 4, total length 4, original flags 1, block size 2, seed 2, CRC-32 of the whole 4). Every frame is a normal code of 85 squares (QR version 17, level M, 504 bytes a layer) with the flag 8.

The reader keeps what it has solved as a system of equations over bits, adds each new frame to it, and the content is complete when the blocks are all determined and the CRC-32 of the whole matches. A frame of another series resets it. A round has `2 x blocks + 6` frames. The animation is shown as a GIF of the frames at the chosen speed, written by the app itself with the 8 colors of the code as its palette.

## Versions

Codes of versions 2 and 3 (version 2 has no compression and files) still open and scan. PNG files in the earlier 16-color format (version 1) still open; photos of them cannot be read.
