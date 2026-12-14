# Proposal

## Why

A live scan test gives its numbers only through "Copy report", so a run that was not copied is lost, and runs cannot be compared later. The numbers should be kept by themselves, in a place where they can be evaluated after the session.

## What Changes

- Each finished live run in the scan test is sent to the development server, which appends it to a log file on the developer's machine.
- What is stored per run: when it was made, the device and browser, the settings, the run's summary and one entry per frame with its timings and whether the code was located and read. No code content and no pictures.
- Only the development server accepts runs. A production build has no such route and the page sends nothing.
- "Copy report" stays.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-scan-test`: the rule that nothing is sent anywhere gains one exception, and runs are stored.

## Impact

- A new development-only server route, the scan test page, `.gitignore` for the log folder and the README.
- No new dependency. The log is a file of JSON lines in `logs/`, ignored by git.
- Later tests, such as a palette test, can write to the same log.
