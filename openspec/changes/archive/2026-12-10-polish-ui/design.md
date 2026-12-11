# Design

## Context

`Reading` renders a password card, then `Scan` and `Read`, each in its own card. `Generate` is one card with the code under its controls. The page frame is 40rem wide, 64rem from 60rem of window. See proposal.md for the problems.

## Goals / Non-Goals

**Goals:**
- A clearer arrangement made with the existing colors, shapes and type.

**Non-Goals:**
- A new visual style, or changes to the header, footer, scanner or photo test page.

## Decisions

### One reading panel
`Reading` owns the only card: a two-column grid for scanning and uploading, and the password row under a divider. A way in use spans both columns (`:has` on the visible scanner or the shown upload), because the scanner and the image-with-result need the width. The order in the page stays scan, upload, password, so the keyboard follows what is seen.

Each way is one large button holding its icon, name and description: the camera's is a button, the upload's is the file input's label, which also takes drops. Once an image is shown, a "Clear" button takes the place of both buttons; the password box is hidden with them, so that an encrypted result has the only password field. A password already typed there is kept and used for a dropped image. A camera still running in the page stays in view.

### Password eye
One change in the shared password field covers creating, reading and unlocking. The button keeps the name "Show password" and uses its pressed state, so a screen reader hears one control that is on or off; the icon is struck out while the text shows.

### Password managers
They go by `type="password"` more than by names, so the field is a text field masked with `-webkit-text-security`, named without "password", and carries the attributes the common managers read to skip a field. Without support for masking it falls back to a password field. The cost: a phone's keyboard treats it as ordinary text and may offer or learn words from it.

### Explanations
The browser's own popover (`popover` and `popovertarget`) behind a round "?" button: Escape and tapping outside already close it, and no library or positioning code is needed. It opens as a small box in the middle of the screen. `title` tooltips were rejected: they never appear on touch.

### Create layout
Two columns from 60rem: form and code. The empty column shows a placeholder, hidden below 60rem. The warning about large codes stays with the code.

### Text or file
No switch: a chosen file takes the text box's place and "Remove file" gives it back, with the text kept. Generating is off while a file is still being read, so that the text is not encoded by mistake.

### Password on one row
The field replaces the checkbox's text, with the strength as a word and a line inside it, so the panel does not grow. The lost-password sentence and the advice on a weak one moved into the "?" popover; the color still warns: red, reddish, orange, yellow, then green for strong. On a phone the word is hidden to leave room for typing: the line shows the strength, and a very weak or weak password also reddens the border.

### Content limit
10 KB, down from 10 MB: about what a code can hold once text is compressed. It is one constant, checked when packing and when unpacking.

### Dialogs and drops
The scan result and the full-screen code are dialogs inside the panels that take drops. A drop over them is refused.

### Level and bar
The level is a radio group drawn as four buttons. The bar is a plain element hidden from screen readers, since the numbers beside it already say the same.

### Centering
Both pages' content sits in a block with automatic top and bottom margins inside a `main` that takes the page's free height, so it is centered when short and starts at the top when it grows.

### Dropping
On both pages the whole panel is the drop area, and a notice covers it while a file is held over it. The Read panel hands the file to the upload part; the Create panel takes it as chosen. Drop areas handle `dragover` and `drop` and pass the first file to the same function as the file input. The inputs stay, so choosing works as before.

### Wording

| Place | Text |
| --- | --- |
| Read, under the title | Scan or upload a color QR code. It is read on your device. |
| Scan | Point the camera at a code on another screen, with all four black corner squares in view. |
| Upload | Choose a downloaded code, or a photo of one. You can also drop it here. |
| Password box | This code has a password |
| Detect images | Shows a picture on top of its code while you scan. |
| Create, under the title | Turn text or a small file into a color QR code. |
| "?" Error correction | Higher levels cope better with glare and damage but hold less. M suits most codes. |
| "?" Size | Content is compressed when that helps. Smaller codes are easier to scan. |
| Code placeholder | Your code will appear here. |
| Under a code | Open it full screen for another device to scan, or download it. |

"Detect images" is explained under its checkbox in the scanner, where there is room for one line.

## Risks / Trade-offs

- [More text crowds a phone] → one line each; the rest behind "?".
- [The scanner behaves differently inside a grid] → it is fixed to the screen on phones as before; check full screen, rotation and the back action.
- [The level buttons are less self-explanatory than "Error correction: M"] → the group keeps its label and its "?".

## Phone check

The user tried both pages on the phone (Android, Brave) and reported both fine: no offer to save or fill a code's password.
