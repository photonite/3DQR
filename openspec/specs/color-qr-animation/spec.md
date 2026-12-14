# color-qr-animation Specification

## Purpose
Carry content that does not fit one code in a series of codes shown as an animation, make the animation downloadable, and read it back with the camera.

## Requirements

### Requirement: Make content into an animation
The creating page SHALL let the user make the content into an animation of codes, but only when the content is more than one code holds, and SHALL accept content of up to 100,000 bytes for it. Content over that limit MUST be refused with a message that states the limit. A code that is not an animation MUST be made exactly as before.

#### Scenario: Large content
- **WHEN** the user chooses the animation and gives content that is larger than one code holds, up to 100,000 bytes
- **THEN** an animation of codes is shown, and the page says how many frames it has and how long one round takes

#### Scenario: Content that fits one code
- **WHEN** the content fits one code
- **THEN** the animation is not offered, and an animation chosen earlier is switched off

#### Scenario: Too large
- **WHEN** the content is more than 100,000 bytes
- **THEN** no animation is made, and the message states the limit

#### Scenario: Content that is too large for one code
- **WHEN** the animation is not chosen and the content is more than one code holds
- **THEN** the page says that the content can be made into an animation

### Requirement: Any enough frames rebuild the content
The frames of an animation SHALL be made so that content can be rebuilt from any set of frames that is a little larger than the content itself, whichever frames they are, in whatever order, and however often one is read.

#### Scenario: Frames missed
- **WHEN** a third of the frames of an animation are never read
- **THEN** the content is still rebuilt, from the frames of later rounds

#### Scenario: Any order
- **WHEN** the frames are read in a different order from the one they are shown in
- **THEN** the content is rebuilt

### Requirement: Only checked content is returned
The scan SHALL return content from an animation only when the whole of it has been rebuilt and passes its integrity check. A frame that is read wrongly MUST be dropped without spoiling the rest, and frames of two different animations MUST NOT be put together.

#### Scenario: Frame read wrongly
- **WHEN** a frame is read with errors
- **THEN** it is not used, and the content is rebuilt from other frames

#### Scenario: Another animation takes its place
- **WHEN** frames of a different animation are read while those of the first are held
- **THEN** the held frames are dropped, and the new animation is read

### Requirement: Download the animation as a GIF
The creating page SHALL offer the animation as a GIF to download, which plays in a browser and a photo gallery, repeats without end, and shows the frames in the 8 colors of the code with no color changed.

#### Scenario: Download
- **WHEN** the user downloads the animation
- **THEN** a GIF file with every frame of the animation is saved, and it repeats when played

#### Scenario: Same as the page
- **WHEN** the downloaded file is played
- **THEN** it shows the frames that the page shows, at the same speed

### Requirement: Choose the speed
The creating page SHALL let the user choose how fast the codes follow one another, at 1, 2 or 4 codes a second, with 2 as the default, and the downloaded file MUST play at the chosen speed.

#### Scenario: Speed chosen
- **WHEN** the user chooses a speed and makes the animation
- **THEN** the page and the downloaded file show the codes at that speed, and the page gives the time one round takes at it

### Requirement: Show the animation on the page
The creating page SHALL show the animation where it shows a code, repeating, and SHALL show it full screen on request in the same way as a code.

#### Scenario: Full screen
- **WHEN** the user opens the animation full screen
- **THEN** it fills the screen, keeps its proportions, and keeps playing

### Requirement: Scan an animation with the camera
The camera scan SHALL collect the frames of an animation as the camera sees them, show how many it has and how many it needs, stop the camera when the content is whole and checked, and then show it as it shows a single code.

#### Scenario: Progress
- **WHEN** frames of an animation are being read
- **THEN** the scan shows how far it is, and the figure only goes forward until the animation is complete or replaced

#### Scenario: Complete
- **WHEN** enough frames have been read
- **THEN** the camera is released and the content is shown, as text or as a file to save

#### Scenario: Single codes
- **WHEN** the camera sees a code that is not part of an animation
- **THEN** it is read as before

### Requirement: Read whole frames of an animation only
While frames of an animation are being read, the scan MUST NOT complete a frame with layers read from other frames, since the frames differ.

#### Scenario: Layers of different frames
- **WHEN** one layer is read from one frame of an animation, and another from the next
- **THEN** they are not put together

### Requirement: Protect an animation with a password
A password given when making an animation SHALL protect the content of the whole animation, and the scan SHALL ask for the password once, after the content is whole.

#### Scenario: Protected animation
- **WHEN** a protected animation has been read to the end
- **THEN** the scan asks for the password, and shows the content when it is right
