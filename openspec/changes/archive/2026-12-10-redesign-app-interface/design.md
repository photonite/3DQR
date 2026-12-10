# Design

## Context

One page holds scanning, generating and reading, styled by a few lines of CSS. The camera, worker and codec code work and stay as they are. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- A consistent look from a few color, space and radius variables, usable one-handed on a phone.

**Non-Goals:**
- A component library, CSS framework or animation library.

## Decisions

### Plain CSS with variables
One global stylesheet. The theme is a set of variables switched by `data-theme` on the root element; without it, `prefers-color-scheme` decides, so "system" follows live changes with no script. The choice is kept in `localStorage` and applied by a small inline script in the head, before first paint. Accents come from the code's own colors.

### Pages
`/` for reading, `/generate` for creating, `/photo-test` unchanged apart from the shared frame. Page changes fade in through a template that remounts per page, which needs no experimental transition API.

### Scanner
A fixed layer over the page on narrow screens, a panel on wide ones. On narrow touch screens the page also asks for full screen, to hide the browser's bars; where that is missing (iPhone Safari) or refused, the layer alone is used. It is asked for once the camera has opened, because a permission prompt would end it. Leaving full screen, as Android's back action does, closes the scanner. The picture covers the layer, so its edges are cut off on screen while the whole frame is still read. The marker overlay is an SVG with the same cover scaling (`xMidYMid slice`), so that it stays lined up. Opening adds a history entry, so Android's back button closes the scanner instead of leaving the app.

### Icons
The header holds both versions and the stylesheet shows the one for the theme in use, following the same rules as the colors. The tab icon is one SVG with a `prefers-color-scheme` query inside, so it follows the device, not the app's switch.

### Full-screen code
A modal `dialog`, which handles Escape and focus.

### Result sheet
Also a modal `dialog`: along the bottom on narrow screens, centred on wide ones.

## Risks / Trade-offs

- [Marker overlay misaligned with a cropped picture] → check positions in the browser and on the phone.
- [Cropping hides part of what the camera sees] → the whole frame is read, so more is read than shown, never less.
- [Existing checks depend on the old page] → move them to the new pages and keep their coverage.

## Phone result

Tried by the user on their Android phone (Brave) on 2026-12-10: "it works well". A review afterwards limited full screen to touch screens and stopped the brackets from animating their rotation; neither was tried on the phone again.
