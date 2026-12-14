## Context

See proposal.md - Why. The scan test builds a `Run` with its frames in `app/scan-test/ScanTest.tsx` and shows a report, with a button to copy it. The app has no `next.config` and no server code; the Next version here differs from older ones, so the route handler and any logging settings are read from `node_modules/next/dist/docs/` before they are written.

## Goals / Non-Goals

**Goals:** runs kept by themselves, readable later, nothing else leaves the page, nothing in production.

**Non-Goals:** a viewer for the log, sending logs anywhere but the machine running the dev server, or logging the ordinary scanner.

## Decisions

- **A route handler for the page's own origin.** `POST /api/test-runs`, called with a relative address, so a phone on `dev:phone` reaches the development server it loaded the page from. Alternative: forwarding browser console lines to the terminal, rejected because lines are not stored and need parsing.
- **Development only.** The route answers 404 unless `NODE_ENV` is `development`, and the page learns this from the answer to a first harmless request, so a production build shows nothing about logging. Alternative: a build flag, rejected as one more thing to forget.
- **A file of JSON lines.** `logs/test-runs.jsonl`, one run per line, appended; the folder is created on first use and ignored by git, like `photos/` and `reports/`. Alternative: one file per run, rejected because comparing runs then needs a merge step.
- **What a line holds.** `{ at, kind, agent, settings, summary, frames }`. `kind` says which test wrote it, so that later tests share the file. Frames carry times and flags only.
- **Checked on the way in.** The route accepts only an object with those fields, limits the body size, and drops any other field, so that code content could not be stored by mistake.
- **When it is sent.** When a run ends, and when the page is hidden during a run, so that a run on a phone is not lost when the browser is switched away. Alternative: sending every frame, rejected as chatty.

## Risks / Trade-offs

- [The log grows] → one line per run is small, and the user can delete the file; nothing reads it back.
- [A phone on the network can write to the developer's disk] → the route only appends the checked fields to one file, exists only in development, and `dev:phone` is already open to the network by design.
- [The page cannot tell that the route exists in a static build] → the first request fails and the page shows nothing about logging.

## Open Questions

None that change the plan.
