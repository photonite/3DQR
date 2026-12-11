## Why

The app does not say who made it or where to find them.

## What Changes

- The footer of every page gets a line "Built by" with the author's name, a link to their GitHub profile and a link to their LinkedIn profile.
- The name and the two addresses are not decided yet: the author gives them before the change is applied.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-web-ui`: every page credits the author.

## Impact

- The shared footer, `app/Footer.tsx`, its styles, and the README if it describes the footer.
- No new dependency. The links are plain links: nothing is requested from GitHub or LinkedIn until one is followed.
