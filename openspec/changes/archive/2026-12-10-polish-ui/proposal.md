## Why

The app works but explains little and looks unfinished: the password box sits alone in its own panel above the two things it belongs to, the upload box says "No file chosen", the Create page is a bare stack of controls with the code far below them, and nothing says what the settings mean.

## What Changes

- Short descriptions on both pages, and tappable "?" buttons for the longer explanations. Nothing depends on hovering, which a phone cannot do; hover text on buttons is an extra for a mouse.
- A character count inside the text box, and the size limit stated on the upload button.
- Read page: scanning, uploading and the password form one panel, with the two ways to read side by side on wide screens, each as one large button, in the middle of the screen. The whole panel takes a dropped image. Once an image is uploaded, a "Clear" button takes the place of both buttons and the password box.
- The Create page's panel is in the middle of the screen too.
- Showing and hiding a password becomes an eye icon.
- Password fields no longer look like a sign-in to password managers.
- The upload control becomes a button like the one on the Create page.
- Create page: on wide screens the code appears beside the form, in a space that shows where it will be.
- A bar shows how full the code is.
- Error correction becomes four buttons instead of a drop-down list.
- The Text and File switch goes: the page starts with the text box, and a button under it uploads a file in its place.
- Images and files can be dragged onto either page's panel, which then shows that it takes the drop.

Not changed: the header, colors, footer, full-screen scanner and color photo test page.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `color-qr-codec`: content is limited to 10 KB instead of 10 MB.
- `color-qr-web-ui`: explanations on the page, the arrangement of both pages, the reading buttons, the password's eye icon, the capacity bar and dropping files.

## Impact

- The Read and Create components, their styles, and one small component for the "?" buttons.
- No new dependency. The stored format and the scanner's behavior stay as they are. The codec's one change is the content limit: a code holding more than 10 KB, made before, is no longer opened.
