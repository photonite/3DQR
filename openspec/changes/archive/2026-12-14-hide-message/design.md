# Design

## Context

The test page and `hidden.ts` already make a filled code, hide a message and read with one password (see the archived `stego-test`). The Create page makes a protected code with `pack` and `encode`; the Read page, the scan and the unlock form open it with `attempt` in `payload.ts`, which tries the public password only. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- The Create page fills every protected single code, and can hide a message in it.
- Every place that reads a protected code opens a hidden message too, with no new field.

**Non-Goals:**
- Hiding in animations, files as hidden messages (the library takes them; the page takes text), a choice of room, or removing the test page.
- Any change to codes without a password.

## Decisions

**The room is the message.** The Create page gives no choice of room. The code is as large as the public content and the message need, and its free space after that is whatever the QR version leaves, filled. A decoy has the smallest block that a message could take, so the two sit in the same range. Alternative: a choice of room as on the test page, which is more to understand and tells nothing more.

**`attempt` moves to `hidden.ts` and tries both.** Its signature stays, so the pages change an import. The one with the lock (`unlock`) stays public-only for the tests that use it. `attempt` cannot stay in `payload.ts`, because `hidden.ts` imports that file.

**The size shown counts the fill.** A protected code's size is its stored bytes, the room the smallest block needs (47 bytes), and the message when hiding one, and it is compared with the level's maximum as now. A protected code at the very limit has no room for the fill, so the limit for it is lower by that much. Alternative: filling when it fits. Rejected, since a code that is sometimes unfilled shows which ones are.

**Text only on the page.** The hidden message is text, from a single field. The library's file support stays for later.

## Risks / Trade-offs

- [Every protected code gets larger] → The fill is at least 47 bytes and at most what the QR version has left; the page shows the size, and the maximum is lowered for protected codes.
- [A hidden message is hidden among this app's protected codes only] → Said in the explanation behind "?" and in the README, as before.
- [Reading tries two keys on every wrong password] → Keys are cached as before; the cost is a second derivation, on a failure only.
- [Codes made before this change have no fill] → They read as before; a hidden message cannot be in them.

## Open Questions

- Whether the test page should be removed once the Create page has the option: decided later, with the phone results.
