---
name: "Raman's drum"
description: "Flat Kanjivaram blue, one gold temple border, and the drum as the only object."
colors:
  silk: "#0b3a8f"
  silk-deep: "#072a6b"
  zari: "#e2b04a"
  zari-pale: "#fbe9bf"
  ink: "#061a42"
  white: "#ffffff"
  bead-hover: "#2a5cb8"
  jackwood: "#8a3d20"
  drumskin: "#e6cb98"
typography:
  display:
    fontFamily: "Rozha, serif"
    fontSize: "clamp(2.125rem, min(5.4vw, 9.4svh), 5.5rem)"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Rozha, serif"
    fontSize: "clamp(2rem, 4.6vw, 3.75rem)"
    fontWeight: 400
    lineHeight: 1.02
  title:
    fontFamily: "Mukta, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Mukta, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Mukta, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  sm: "4px"
  md: "12px"
  full: "50%"
spacing:
  xs: "8px"
  sm: "18px"
  md: "24px"
  lg: "48px"
components:
  button:
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 14px 0"
    height: "48px"
  button-primary:
    backgroundColor: "{colors.zari}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "48px"
  button-hover:
    backgroundColor: "{colors.zari-pale}"
    textColor: "{colors.ink}"
  bead-in-tune:
    backgroundColor: "{colors.zari}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "44px"
  bead-out-of-tune:
    backgroundColor: "{colors.silk}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    size: "44px"
---

# Design System: Raman's drum

## Overview

**Creative North Star: "Silk behind a December kutcheri"**

The page is a stage backdrop of Kanjivaram silk. Blue covers the whole first screen, one zari-gold border with temple points runs along its foot, and the mridangam head seen from above is the only object. The silk is flat. Depth belongs to the drum.

The border is not decoration: it is the score. The temple points are the harmonics and the beads are the overtones, so laying paste is read as beads moving onto points. The design refuses the synth panel and the oscilloscope.

**Key Characteristics:**
- Full-bleed blue with a faint woven stripe.
- One gold border that doubles as the instrument's axis.
- One physical object, painted on canvas in wood, hide and black paste.
- Rozha One for headings and numerals, Mukta for everything read.
- Tuning state shown by shape as well as colour.

## Colors

Two blues, two golds and white, with warm browns kept inside the drum.

### Primary
- **Kanjivaram Blue** (silk): the stage field, the out-of-tune bead fill, the pinstripe in the gold border and the strike ring on the skin.
- **Zari Gold** (zari): the temple border, in-tune beads, button outlines, the primary button, text selection, link hover and the scrollbar thumb.

### Secondary
- **Pale Zari** (zari-pale): links, the focus outline, the hint line and hover fills.

### Neutral
- **Deep Indigo** (silk-deep): the reading sections below the stage and the scrollbar track.
- **Ink** (ink): text and lines on gold.
- **White** (white): text on blue, bead outlines and still lines.
- **Bead Hover Blue** (bead-hover): hover fill of an out-of-tune bead, used nowhere else.

### The drum's materials
These colour the canvas drawing only: jackwood (jackwood, lit #a3502b, shaded #4a1d10), strap hide (#d9bd8c), plaited rim (#e3c795 and #caa870 over #5d4326), skin (drumskin, from #f3dfb6 to #cda869) and a near-black cracked paste whose opacity follows its thickness.

### Named Rules
**The Shape Says It Too Rule.** In tune is a solid gold disc; out of tune is a blue disc with a dashed white outline. Colour never carries it alone.

**The Browns Stay On The Drum Rule.** Wood and hide colours paint the instrument and do not appear in the interface.

## Typography

**Display Font:** Rozha One, served locally as `Rozha` (serif fallback)
**Body Font:** Mukta at 400, 600 and 700, served locally (sans-serif fallback)

Rozha One has heavy stems and fine hairlines and appears only large. Mukta carries the state line, controls and prose.

### Hierarchy
- **Display** (400, fluid to 5.5rem, 0.98): the one h1, balanced, at most 11ch on wide screens. At 860px and below it is clamp(1.75rem, 8.6vw, 3.25rem) with no measure limit.
- **Headline** (400, fluid to 3.75rem, 1.02): section h2. The closing section steps down to clamp(1.75rem, 3vw, 2.5rem).
- **Title** (600, 1.375rem, 1.35): the live state line, at most 32ch; 1.0625rem on phones.
- **Body** (400, 1.125rem, 1.55): prose in columns; the hint line is capped at 48ch and set 1rem at 1.3 on phones.
- **Label** (600, 1.0625rem, 1): buttons; the primary button is 700.
- **Numeral** (Rozha 400, 26px, 19px on phones): the digits 1 to 5 under the large temple points.

## Layout

The first screen is a two-column grid: heading and state at top left, actions below them, the drum in the right column, the score across the full width at the foot. It is 100svh tall, held between 640px and 1080px. The side padding is clamp(16px, 4vw, 60px) and the column gap 24px.

At 860px and below it becomes one column in the order heading, drum, score, actions; height is free with a minimum of 100svh, and the drum row is at least min(64vw, 340px). Actions form a two-column grid with 8px gaps.

The score is clamp(178px, 27svh, 226px) tall over a 78px border (158px and 56px on phones). A bead's horizontal position is its frequency ratio; beads that would collide stack upward.

The reading sections use clamp(56px, 8vw, 110px) vertical padding. The first has three equal columns, the closing one two columns up to 1120px, and both collapse to one. Column gaps are 24px by 48px.

## Elevation & Depth

The interface is flat: no CSS box shadows, no glow. The silk has two repeating 1px thread gradients (white at 3% vertically, black at 7% horizontally) for texture, not depth. The two reading sections are separated from the stage by the change to Deep Indigo alone.

### Shadow Vocabulary
- **Drum contact shadow** (canvas, `#02102e99`, blur 0.1 of the head radius, offset down 0.035 of it): under the wooden shell only.

### Named Rules
**The Flat Silk Rule.** Only the drum casts a shadow.

## Shapes

Circles for the drum and the overtones, triangles for the border. Buttons have barely softened corners (4px) and 2px gold borders. The drum canvas has a 12px radius that shows only as its focus outline. The temple border is a row of small triangles (26px pitch, 13px on phones, adjusted to divide the harmonic spacing) with five tall ones at harmonics 1 to 5, over a solid gold band crossed by one thin blue line.

## Components

### Buttons
Outlined in gold, plain and firm.
- **Shape:** 4px corners, 2px zari border, at least 48px high (46px on phones).
- **Default:** transparent with white label.
- **Primary:** zari fill, ink label, weight 700. One per screen.
- **Hover:** zari-pale fill and ink label, only on devices that hover.
- **Active:** moves down 1px.
- **Focus:** 3px zari-pale outline, offset 3px.
- **Disabled:** `aria-disabled`, 45% opacity, default cursor; stays focusable.

### Overtone beads
Each bead is one overtone and a button that plays it alone.
- **Size:** 44px; 34px on phones with the hit area extended 5px each side.
- **Face:** 2px lines showing where the skin stays still: diameters and circles, or the traced lines when the paste is lopsided.
- **In tune** (within 50 cents): solid zari, ink lines.
- **Out of tune:** silk fill, dashed white outline, white lines.
- **Hover:** bead-hover fill, or zari-pale when in tune.
- **Selected:** solid 5px white outline.
- **Motion:** slides to its new place over 0.7s on cubic-bezier(.16, 1, .3, 1).

### The temple border (signature)
The gold axis the beads sit over, drawn as inline SVG at the foot of the first screen with ink numerals. It is hidden from assistive tech; the beads carry the labels.

### The drum head (signature)
A canvas with a circular touch area over the skin. Tap strikes, drag smears paste. A strike shows the slowed-down movement as light and dark on the skin; choosing a bead gathers white sand on its still lines. New paste spreads out over 420ms. A blue ring marks the strike point.

### Links
Zari-pale, underline offset 3px, zari on hover.

### State line
One sentence in the title style that reports the skin, how many overtones are in tune and the average miss. Its height is reserved so the actions do not jump.

## Do's and Don'ts

### Do:
- **Do** keep the drum as the only pictured object.
- **Do** show tuning by fill and outline style as well as by gold.
- **Do** keep every control usable by keyboard and at about 44px or larger.
- **Do** drop transitions and the ringing animation under `prefers-reduced-motion`.
- **Do** draw the overtones so the page works with sound off.

### Don't:
- **Don't** build a synth panel or an oscilloscope.
- **Don't** add glow or box shadows to the silk.
- **Don't** add a second gold border; there is one and it is the score.
- **Don't** use the drum's browns for interface elements.
- **Don't** set Rozha One in running text or buttons.
