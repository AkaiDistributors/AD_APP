---
name: AKAI DISTRIBUTORS
description: One installable work app for AKAI Distributors' dealers, office, sales officers and warehouse, on a soft sage field with white cards and one green.
colors:
  leaf-green: "#477f4a"
  leaf-green-hover: "#417646"
  leaf-green-bright: "#4f8b52"
  sprout-green: "#6aa86b"
  leaf-green-deep: "#2f6b33"
  green-mist: "#a9cfa9"
  pale-leaf: "#dcecd9"
  mint-wash: "#eef6ec"
  sage-field: "#e6eee5"
  white-card: "#ffffff"
  soft-row: "#f3f8f2"
  leaf-line: "#e1ebdf"
  field-edge: "#869783"
  graphite: "#2d2f2e"
  graphite-hover: "#3f4441"
  ink-soft: "#555b57"
  ink-muted: "#646a66"
  ok: "#276b4d"
  ok-wash: "#dcefe5"
  wait: "#85510a"
  wait-wash: "#f7e8cf"
  bad: "#ab3b30"
  bad-wash: "#f7dcd8"
  lamp-on: "#3fa06a"
  lamp-wait: "#d18e24"
  lamp-off: "#cf4b3f"
  group-sales: "#3f7f45"
  group-sales-wash: "#e7f2e5"
  group-match: "#67771f"
  group-match-wash: "#eff2df"
  group-service: "#2f7d72"
  group-service-wash: "#e1f1ee"
  group-perf: "#7d4f9a"
  group-perf-wash: "#f1e8f6"
  group-tools: "#b0473d"
  group-tools-wash: "#f8e7e5"
typography:
  display:
    fontFamily: "DM Sans, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "DM Sans, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(26px, 3.2vw, 34px)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  figure:
    fontFamily: "DM Sans, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  title:
    fontFamily: "DM Sans, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "DM Sans, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "DM Sans, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "13.5px"
    fontWeight: 600
    lineHeight: 1.35
  bill-title:
    fontFamily: "DM Sans, Arial, sans-serif"
    fontSize: "23px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "0.02em"
rounded:
  sm: "12px"
  control: "14px"
  md: "16px"
  tile: "18px"
  card: "20px"
  plate: "22px"
  sheet: "28px"
  signin: "36px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "22px"
  block: "30px"
components:
  button-primary:
    backgroundColor: "{colors.leaf-green}"
    textColor: "{colors.white-card}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.leaf-green-hover}"
  button-soft:
    backgroundColor: "{colors.pale-leaf}"
    textColor: "{colors.leaf-green-deep}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "46px"
  button-dark:
    backgroundColor: "{colors.graphite}"
    textColor: "{colors.white-card}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "46px"
  button-dark-hover:
    backgroundColor: "{colors.graphite-hover}"
  button-quiet:
    backgroundColor: "{colors.white-card}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "46px"
  button-small:
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "38px"
  button-round-go:
    backgroundColor: "{colors.sprout-green}"
    textColor: "{colors.white-card}"
    rounded: "{rounded.pill}"
    size: "58px"
  input:
    backgroundColor: "{colors.white-card}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "50px"
  icon-square:
    backgroundColor: "{colors.group-sales-wash}"
    textColor: "{colors.group-sales}"
    rounded: "{rounded.control}"
    size: "44px"
  list-row:
    backgroundColor: "{colors.white-card}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.tile}"
    padding: "14px 16px"
    height: "76px"
  status-card:
    backgroundColor: "{colors.leaf-green-bright}"
    textColor: "{colors.white-card}"
    rounded: "{rounded.plate}"
    padding: "20px 22px"
  signin-card:
    backgroundColor: "{colors.white-card}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.signin}"
    padding: "22px 26px 26px"
  segmented-tab-on:
    backgroundColor: "{colors.white-card}"
    textColor: "{colors.leaf-green-deep}"
    rounded: "{rounded.sm}"
    height: "40px"
  nav-item-active:
    backgroundColor: "{colors.pale-leaf}"
    textColor: "{colors.leaf-green-deep}"
    rounded: "{rounded.sm}"
    height: "40px"
  tabbar:
    backgroundColor: "{colors.white-card}"
    textColor: "{colors.ink-muted}"
    height: "70px"
  role-chip:
    backgroundColor: "{colors.mint-wash}"
    textColor: "{colors.leaf-green-deep}"
    rounded: "{rounded.sm}"
    height: "34px"
---

# Design System: AKAI DISTRIBUTORS

## Overview

**Creative North Star: "The Green Clock-In"**

AKAI Hub looks like a calm attendance app: a light sage page, white rounded cards floating on it, one green that means "do this" or "all is well", and small coloured line icons sitting in soft squares. It is a work tool for people standing in shops, warehouses and on the road, so everything is big, rounded and readable at arm's length, and nothing on screen competes with the next action. The reference the owner chose is a soft-green, Dribbble-style attendance UI; the build follows it with a sign-in card, a greeting header, a green status card, list rows with chevrons and a bottom tab bar on phones.

The one moment of atmosphere is the sign-in card. A 6-second flat illustration of a black ceramic watch with rose-gold markers and a green second hand turns gently on a light green floor; the brand name, the tag "Authorised dealer" and a round green arrow sit under it for a 2-second opening, then the form slides open beneath the card. After that the app is still: white cards, green actions, plain sentence-case words.

The earlier rose gold and cream look was rejected by the owner and replaced in full. Some CSS variable names from it survive as aliases (`--rose`, `--rose-d`, `--rose-dd`, `--rose-l`, `--rose-ll`, `--blush`, `--espresso`, `--amber`, `--yellow`, `--enamel`, `--blue`, `--serif` and others in `core/ui.css`; `--rs`, `--rsd`, `--rsl`, `--rsll`, `--es`, `--cr` in `core/theme.css`). Every one of them now resolves to the green system or to DM Sans. They are kept so older section code keeps working, not as a second palette.

**Key Characteristics:**
- Light sage page, white cards with large soft radii (18 to 36px) and low green-tinted shadows.
- One green for the main action and the healthy status; a pale green for the second action.
- Coloured 1.6px line icons on pale squares of the same hue, one hue per section group.
- List rows with a chevron, a status card in green with a pale button, a bottom tab bar on phones.
- DM Sans only, self-hosted, sentence case for every label.
- One ambient motion: the watch film on the sign-in card.

## Colors

A cool sage-and-white field carrying one leaf green, with five muted group hues used only inside icon squares.

### Primary
- **Leaf Green** (`leaf-green`): the fill of every main button (Continue, Sign in, Install, Save) on the hub, the admin console and the section pages, and the active step number. White text on it passes AA (4.77:1). Hover darkens to **Leaf Green Hover**.
- **Bright Leaf** (`leaf-green-bright`): the focus ring, the caret, the input focus border with its 16% halo, links, the active phone tab and the start of the status-card gradient (to `#467f4a`). Use it for small marks and fills, not for body-size text on white (4.08:1).
- **Sprout Green** (`sprout-green`): the light end of green gradients: the round arrow on the sign-in card, the avatar gradient and the bill header gradient.
- **Deep Leaf** (`leaf-green-deep`): text and icons on pale green: soft buttons, the active nav item, the active segmented tab, role chips, badges.

### Secondary
- **Pale Leaf** (`pale-leaf`): the soft secondary button and the selected row in the rail, the section switcher and the top nav. On section pages the soft secondary is the near value `#e3f1e1`.
- **Green Mist** (`green-mist`) and **Mint Wash** (`mint-wash`): light borders on green-tinted totals and the background of role chips, the one-code tag and the eye button hover.

### Tertiary
Group hues, each a line colour plus a wash of the same hue, used only together inside an icon square: **Sales** green (`group-sales` on `group-sales-wash`), **Match** olive (`group-match` on `group-match-wash`), **Service** teal (`group-service` on `group-service-wash`), **Performance** purple (`group-perf` on `group-perf-wash`), **Tools** red (`group-tools` on `group-tools-wash`). Home rows in the rail use a neutral pair (`#555b57` on `#eef1ee`). The admin console repeats the same five pairs for its section headers.

### Neutral
- **Sage Field** (`sage-field`): the page behind every screen on the hub, admin console and section pages.
- **White Card** (`white-card`): cards, list rows, sheets, rail, section header bar, tab bar, inputs.
- **Soft Row** (`soft-row`): table heads, info boxes, hover on rows, the admin matrix head. The sign-in inputs rest on `#f7faf6` and turn white on focus.
- **Leaf Line** (`leaf-line`): borders inside cards and tables. Hairlines elsewhere are `rgba(30,40,32,.09)` and `.16`.
- **Field Edge** (`field-edge`): the 1.5px border of every input and select (3.1:1 against white).
- **Graphite** (`graphite`): body text, the dark button, toasts, the update bar and the admin save bar. **Ink Soft** (`ink-soft`) for labels and secondary text; **Ink Muted** (`ink-muted`) for captions and hints (4.67:1 on sage, 5.53:1 on white).
- **Status**: OK (`ok` on `ok-wash`), Waiting (`wait` on `wait-wash`), Problem (`bad` on `bad-wash`). Status lamps are 10px dots with a 3px halo of their own colour at 16%: `lamp-on`, `lamp-wait`, `lamp-off`.

### Named Rules
**The One Green Rule.** Each screen has one filled green action at a time. The sign-in card shows the round green arrow, then, once it is gone, one green Continue or Sign in. Home spends its green on the status card, so the card's own button is pale white-green and the only filled green button is Install. Secondary actions are pale green, white with a hairline, or graphite.

**The Alias Rule.** `--rose…`, `--blush`, `--espresso`, `--amber`, `--yellow`, `--enamel`, `--blue` and `--serif` are old names. They hold green, graphite or DM Sans values; new code uses `--green…`, `--ink…` and `--font`.

## Typography

**Display Font:** DM Sans (self-hosted variable WOFF, weights 300 to 800, with system-ui fallback)
**Body Font:** DM Sans
**Label/Mono Font:** DM Sans; the admin console uses the system monospace only for raw script and link text.

**Character:** One clean geometric sans for everything. Hierarchy comes from weight (400 body, 600 labels and buttons, 700 titles, 800 only on printed bills) and size, never from a second family or from capitals.

### Hierarchy
- **Display** (700, 28px, 1.15, -0.01em): the brand name on the sign-in card; it steps down to 24px once the form opens. The admin page titles use 700 at 40px (26px on phones).
- **Headline** (700, clamp(26px, 3.2vw, 34px), 1.15): the person's name under the greeting on home.
- **Figure** (700, 30px, tabular numerals): the time of last sync on the status card (26px on phones). Admin stat figures use 700 at 46px.
- **Title** (700, 15.5 to 21px): list-row names (15.5px), block headings (17px), card titles on section pages (18px), form headings (21px), sheet titles (20px).
- **Body** (400, 15px, 1.5): running text; leads 14.5px in Ink Soft.
- **Label** (600, 13.5px): field labels, chips, nav items, tabs (12px in the tab bar), captions 12.5 to 13px in Ink Muted.
- **Bill title** (800, 23px, 0.02em): "AKAI DISTRIBUTORS" in white on the green bill header, with the document name under it in 600 13px.

### Named Rules
**The Sentence Case Rule.** Every label, heading, table head, tab and button is in sentence case with normal letter spacing. The section skin removes the original pages' capitals and tracking (`text-transform:none`, `letter-spacing:0`). Capitals are kept only for the company name as a wordmark and for typed codes (access codes, dealer codes), which are data.

**The One Family Rule.** DM Sans is the only face, in the hub, the admin console, the section pages and the downloaded bills. `--serif` and `--akai-serif` point to it.

## Layout

The hub is a single centred column (max 1080px, padding clamp(20px, 3vw, 36px) top and clamp(16px, 3vw, 28px) sides). Home reads top to bottom: greeting row with avatar, green status card (22px below), "Your sections" list rows in an auto-fill grid (min 320px columns, 12px gap), recent rows, two notice cards side by side (one column under 760px), the get-the-app card. Blocks are separated by 30px; items inside a block by 12px.

On computers (above 760px) a 66px top bar carries the AD roundel with the name, text tabs (labels drop under 900px), a network pill and the avatar with its status dot. Opening a section shows a 248px white rail of section rows on the left and a 60px white header bar over the section frame.

On phones (760px and below) the top bar and rail go away; a 70px white bottom tab bar (Home, Sections, Sync, Admin, Account) takes over, with an icon over a 12px label, and the active tab in green. Sheets rise from the bottom with 28px top corners and a grab handle; on computers they are centred dialogs.

The sign-in screen is one centred white card (max 440px) on the sage field. The film is 300px square at the opening, 190px when the form is open and 120px on step two; the form opens below it by height and opacity over 0.55s.

The section pages sit in a 680px column with 14px side padding; the admin console is a 240px sticky side nav beside a content grid (max 1280px) that becomes one column under 980px.

## Elevation & Depth

Depth is soft and green-tinted: white surfaces lift off the sage field with long, low shadows; nothing has a hard edge or a dark drop. Borders are mostly absent on cards; hairlines separate rows inside them.

### Shadow Vocabulary
- **Card** (`0 10px 30px -14px rgba(40,70,45,.22), 0 1px 3px rgba(40,70,45,.06)`): notice cards, the get-the-app card, general white panels.
- **Raised** (`0 24px 60px -24px rgba(40,70,45,.35), 0 2px 8px rgba(40,70,45,.06)`): the sign-in card, sheets, the update bar.
- **List row** (`0 8px 22px -14px rgba(40,70,45,.3), 0 1px 2px rgba(40,70,45,.05)`), lifting on hover to `0 14px 28px -16px rgba(40,70,45,.4)` with a 2px rise.
- **Section plate** (`0 22px 44px -28px rgba(40,70,45,.5), 0 2px 6px rgba(40,70,45,.06)`): white cards on the section pages.
- **Green glow** (`0 8px 18px -10px rgba(40,90,45,.75)`): under filled green buttons; the status card carries `0 18px 34px -20px rgba(40,90,45,.9)`.
- **Tab bar** (`0 -10px 30px -18px rgba(40,70,45,.25)`): the phone tab bar, cast upward.

### Named Rules
**The White Cards On Sage Rule.** Content lives on white cards placed on the sage field; the field itself never carries content without a card, and cards are never set on white. Selected states are pale green fills, not stronger shadows.

## Shapes

Everything is generously rounded and nothing is sharp. Radii grow with the size of the surface: 12px for small buttons, nav items and the rail's rows; 14px for buttons, inputs and icon squares; 16px for tables and menus; 18px for list rows and notice cards; 20 to 22px for cards and the status card; 28px for sheets; 36px for the sign-in card (30px on phones). Chips and badges are full pills; the avatar, the status dots, the lamps and the sign-in arrow are circles. Icons are drawn in a 24px box with 1.6px round-capped, round-joined strokes and no fill.

## Components

### Buttons
Calm and solid, sized for thumbs.
- **Shape:** rounded rectangle (14px), 46px high, 20px side padding, 600 15px label; the small size is 38px high with 12px corners.
- **Primary:** Leaf Green fill, white label, green glow; hover to Leaf Green Hover. On section pages the main action is the same green as a soft vertical gradient (`#477f4a` to `#3a6c3f`) with an inner highlight.
- **Soft:** Pale Leaf fill with Deep Leaf text, the second action (the section pages' "primary" class uses it).
- **Dark:** Graphite fill, white text: the strong secondary, such as saving a new password.
- **Quiet:** white with a 16% hairline, Graphite text, for back, reload, close and discard.
- **Danger:** white with Problem red text and a pale red border.
- **Press:** scale to 0.98 over 0.15s; disabled at 55% opacity.

### Signature: Sign-in card
A white card with 36px corners and the Raised shadow. Inside, a 24px-rounded square plays the watch film; under it the name (Display) and the tag "Authorised dealer" in Ink Muted; then a 58px round Sprout Green arrow for the 2-second opening. Pressing it, or the timer, hides the arrow and opens the form below by height. The form has a two-step flow: access code, then a role chip (an icon square at 24px on Mint Wash) with a back button, a two-option segmented control (Sign in / Create account) on `#eef3ed` whose active half is white with Deep Leaf text, and the fields.

### Signature: Status card
A green gradient card (`#4f8b52` to `#467f4a`, 22px corners) with a small white caption, the last-sync time as a 30px tabular figure, a status line, and one pale button (`rgba(255,255,255,.88)` fill, Deep Leaf text). It is the screen's green; nothing else on home competes with it except the Install button when the app is not yet installed.

### Signature: List rows
White rows, 76px minimum, 18px corners, 14px 16px padding: an icon square, a 15.5px bold name over a 13px Ink Muted line, and a Bright Leaf chevron at the right. Hover lifts 2px; press scales to 0.99. An "Open" pill (OK on OK Wash) marks a section already loaded.

### Signature: Icon squares
A 44px square with 14px corners, the group's wash as background and the group's colour as a 1.6px line icon. Smaller copies are 36px/11px in sheets and headers, 34px/10px in the rail and 24px/8px in the role chip.

### Chips
- **Style:** full pill, 32px high, 600 13.5px, white with a Leaf Line border and Ink Soft text. Status chips use the status pairs; the role chip is a 12px-cornered Mint Wash chip with Deep Leaf text.

### Cards / Containers
- **Corner Style:** 18px (notice and app cards), 20px (panels), 22px (section-page cards), 28px (sheets), 36px (sign-in).
- **Background:** White Card on Sage Field; info boxes and table heads inside use Soft Row.
- **Shadow Strategy:** see Elevation & Depth.
- **Border:** none on cards; Leaf Line on tables, info boxes and dropdowns.
- **Internal Padding:** 16 to 22px.

### Inputs / Fields
- **Style:** white, 1.5px Field Edge border, 14px corners, 50 to 52px high, 16px text (no zoom on phones). Labels sit above in 600 13.5px Ink Soft.
- **Focus:** border turns Bright Leaf with a 4px halo at 16%; the sign-in fields also turn from `#f7faf6` to white.
- **Error:** Problem red border with a 4px red halo at 12%, and a red message with an icon below.
- **Password fields** carry a 44px eye button inside the right edge.

### Navigation
- **Top bar (computers):** 66px, white at 82% with a 16px blur, a hairline under it. Text tabs are 40px high, 12px corners, Ink Soft at rest, a `#f1f6f0` hover and Pale Leaf with Deep Leaf text when active. A red count badge marks waiting entries.
- **Rail and section header:** white rail of 46px rows (icon square plus name), active in Pale Leaf; the section header shows the icon square and name, a quiet Back button, switch and reload icon buttons.
- **Tab bar (phones):** 70px white bar with an upward shadow, five tabs of a 22px line icon over a 12px label; inactive grey, active Bright Leaf.
- **Sheets:** white, 28px corners, scrim `rgba(30,40,32,.32)`; rows like the rail.

### Section page skin
The six section pages keep their own logic and markup and are re-skinned by `core/theme.css`: sage page, white 22px cards, green main buttons, Pale Leaf secondary buttons, Soft Row table heads, a solid Leaf Green head on the target tables, Pale Leaf total rows, and the sales-order summary as a green gradient card with frosted white cells. All capitals and tracking are removed.

### Bills (downloaded JPG challan, order slip, match report)
A 540px white sheet in DM Sans. The header is a 16px-cornered green gradient (`#477f4a` to `#4f8b52` to `#6aa86b`, 135°) with the white AD monogram at 48px and the company name in 800 23px white, the document name under it in `#dff0dc`. Key facts sit in a two-column grid of Soft Row info boxes (10px corners, Leaf Line border, 10px Ink Muted caption over a 13px bold value).

### Motion
State transitions are short (0.15 to 0.2s) on transform, colour and shadow, with `cubic-bezier(.2,.8,.2,1)` for presses and `cubic-bezier(.16,1,.3,1)` for lifts and the sign-in form opening (0.55s). Under reduced motion every animation and transition is switched off, the watch film is paused on its poster, and the opening waits 0.9s instead of 2s.

**The Quiet Motion Rule.** The only ambient motion in the app is the watch film on the sign-in card. Everything else moves only in answer to a touch or a state change; the scanner laser and spinners run only while scanning or working.

**The Soft Squares Rule.** Every section icon is a coloured line icon on a pale square of the same hue, from the five group pairs. No filled icons, no white icons on solid colour squares, no icon without its square in lists.

## Do's and Don'ts

### Do:
- **Do** keep one filled Leaf Green action per screen; make every other action Pale Leaf, white with a hairline, or Graphite.
- **Do** place content on white cards with 18 to 36px corners on the Sage Field, with the green-tinted shadows listed above.
- **Do** draw icons as 1.6px line icons in a 24px box and set section icons in a 44px, 14px-cornered square of their group's wash.
- **Do** use DM Sans only, with weight for hierarchy and tabular numerals for times, counts and money.
- **Do** write every label, heading, tab and button in sentence case.
- **Do** use the status pairs (OK, Waiting, Problem) and the three lamps for connection and sync state.
- **Do** keep the watch film's poster as the still for offline use and reduced motion, and leave the mp4 out of the service-worker cache.
- **Do** use the AD monogram as the only mark: green on white, white on green.

### Don't:
- **Don't** bring back the rose gold, cream, blush or espresso look; the old variable names are aliases only.
- **Don't** add a second filled green button beside the main action or beside the green status card.
- **Don't** use all-capitals or tracked-out labels, eyebrows above headings, or a serif face.
- **Don't** add ambient animation beyond the sign-in watch film: no looping backgrounds, shimmer, or decorative motion on home or the section pages.
- **Don't** use Titan Company logos or trademarks as decoration, or generated imagery anywhere.
- **Don't** set small text in Bright Leaf or white-on-Bright-Leaf at caption size; use Leaf Green or Deep Leaf where text must pass 4.5:1.
