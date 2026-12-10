# Design

## Context

The upload section shows a picture only when a file is read as a photo, through `CornerPicker`, which the photo test also uses at 95% of the window's width. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- One layout for both ways an upload is read.

**Non-Goals:**
- Zooming or panning the picture, and any change to the scan result sheet.

## Decisions

### Always show the loaded preview
The reduced copy already made for marking is shown for an exactly read PNG too, without marks and without taking clicks.

### Layout
A two-column grid from about 60rem wide: image on the left, result on the right, aligned at the top. Narrower, the columns stack. The frame widens to about 64rem on such screens, header and footer with it, on every page: widening only the home page made the header and panels jump when switching pages. A stable scrollbar gutter keeps them from shifting sideways where scrollbars take space.

### Scaling
The canvas keeps its aspect ratio under a maximum width of its column and a maximum height of about 75% of the window. Clicks are already mapped by the element's size, so marking needs no change. The photo test keeps its own sizing through a class passed to the shared picker.

## Risks / Trade-offs

- [Marking is less precise on a smaller picture] → the markers are only a fallback, and reading already refines the marked points; check with the real photos.
