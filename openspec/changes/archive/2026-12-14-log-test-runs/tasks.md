## 1. The route

- [x] 1.1 Read the route handler documentation in `node_modules/next/dist/docs/`, then add `POST /api/test-runs` that appends a checked run to `logs/test-runs.jsonl` in development and answers 404 otherwise, and add `logs/` to `.gitignore`. Verify with a unit test of the handler: a valid run is appended, a run with extra fields is stored without them, an oversized body is refused, and a production setting gives 404.

## 2. The scan test

- [x] 2.1 Send each finished run, and a run in progress when the page is hidden, to the route from `app/scan-test/ScanTest.tsx`, and show whether it was stored. Verify with a browser check that a run produces one line in the log file, that none is sent when the route answers 404, and that nothing in the line holds code content.

## 3. Documentation and phone check

- [x] 3.1 Describe the log in the README: where it is, what a line holds and that it exists only in development. Verify by reading it.
- [x] 3.2 On the phone, run a scan test and check that the line appears on the computer without copying anything.
