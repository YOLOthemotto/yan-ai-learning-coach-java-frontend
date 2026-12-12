---
name: Yan AI Learning Coach
description: An engineer's study workbook for clear, step-by-step technical learning.
colors:
  paper: "#fbfcfc"
  canvas: "#f0f4f5"
  paper-edge: "#e0e7e9"
  ink: "#1b2c35"
  ink-soft: "#475b64"
  ink-muted: "#5d7179"
  rule: "#d7e0e2"
  signal: "#c84b2f"
  signal-dark: "#9d361f"
  signal-wash: "#f8eae5"
  focus: "#145c78"
  danger: "#9a3026"
  danger-wash: "#f9ecea"
  masthead-rule: "#bdcace"
  control-edge: "#aebdc1"
  send-hover: "#762715"
  transcript-mark-edge: "#9aaeb4"
  error-rule: "#bd8175"
  error-copy: "#74362e"
  selection: "#275d6f"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Segoe UI, sans-serif"
    fontSize: "clamp(2.5rem, 5.2vw, 4.15rem)"
    fontWeight: 650
    lineHeight: 1.14
    letterSpacing: "-0.045em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.8
  label:
    fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace"
    fontSize: "10px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0.11em"
rounded:
  square: "0px"
  mark: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.signal-dark}"
    textColor: "#ffffff"
    rounded: "{rounded.square}"
    padding: "0 13px"
    height: "40px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.danger}"
    rounded: "{rounded.square}"
    padding: "0 12px"
    height: "36px"
  input-composer:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "12px 8px 8px 0"
    height: "58px"
  card-composer:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "5px 7px 7px 18px"
---

# Design System: Yan AI Learning Coach

## Overview

**Creative North Star: "The Engineer's Study Workbook"**

The interface should feel like a calm, well-kept technical workbook: a cool instrument-paper canvas, dark readable ink, fine rules, and sparse signal-orange index marks. It treats an answer as a field note worth understanding, not a generic chat bubble. System sans-serif typography keeps Chinese and technical vocabulary practical and legible; square controls and restrained geometry preserve the feeling of a working tool.

The page is an independent, temporary study session. Its visual story is deliberately honest: ask one question, read a clear explanation, and try another; a refresh clears the page. There is no fabricated conversation history, persistent notebook, or implied agent capability.

**Key Characteristics:**
- Cool paper, dark ink, and a restrained signal-orange accent.
- Fine rules and editorial indexing instead of ornamental panels.
- Direct, readable hierarchy with a firmly anchored composer.
- Temporary question-and-answer notes; no fake history or persistence.

## Colors

A cool near-white paper and blue-gray ink establish a quiet reading surface; orange-red is reserved for meaningful index and action emphasis.

### Primary
- **Signal Orange** (#c84b2f): Sparse index marks and visual cues; the darker companion (#9d361f) provides legible emphasized text and the primary send action.
- **Cool Focus Blue** (#145c78): Visible keyboard focus indicator, distinct from the warm action color.

### Neutral
- **Instrument Paper** (#fbfcfc): Main composer and note surfaces.
- **Cool Canvas** (#f0f4f5): Page background behind the paper-like surfaces.
- **Paper Edge** (#e0e7e9): Subtle edge distinction for the sheet surface.
- **Dark Ink** (#1b2c35): Primary text and headings.
- **Soft Ink** (#475b64): Supporting explanatory text.
- **Muted Ink** (#5d7179): Metadata and less prominent labels.
- **Fine Rule** (#d7e0e2): Dividers between indexed notes and suggestions.
- **Signal Wash** (#f8eae5): Soft warm contextual tint where needed.
- **Danger** (#9a3026): Error emphasis; **Danger Wash** (#f9ecea) is its soft background.

**The Signal-Not-Fill Rule.** The warm accent is an index and action signal, not a large decorative color field; reserve it for small marks, emphasized text, and the primary action.

## Typography

**Display Font:** System sans-serif stack with platform Chinese fonts (PingFang SC, Hiragino Sans GB, Microsoft YaHei) and Segoe UI fallbacks.
**Body Font:** The same system stack for consistent Chinese and Latin technical text.
**Label/Mono Font:** ui-monospace, SFMono-Regular, Consolas, monospace.

**Character:** Practical and direct, with a compact display headline and comfortable body leading. Monospaced labels provide the workbook's technical annotation without turning prose into code.

### Hierarchy
- **Display** (650, clamp(2.5rem, 5.2vw, 4.15rem), 1.14 line-height): The welcome headline; it scales down for short desktop viewports and narrow screens.
- **Title** (680, 15px, normal line-height): Compact wordmark in the masthead.
- **Body** (400, 15px, 1.8 line-height): Transcript answer and longer reading content; keep readable measure near 72ch.
- **Label** (400, 10px, 1.55 line-height, 0.11em tracking): Index marks and technical session annotations.
- **Supporting copy** (400, 16px, 1.75 line-height): Welcome explanation; reduced on narrow screens.

## Layout

Use one centered reading column, not a dashboard grid or persistent sidebar. The masthead is capped at 1344px; the workspace and note/composer column at 1040px and 840px respectively. On desktop, the welcome sheet uses a narrow index rail beside the headline, explanation, and three numbered prompt examples. The composer remains anchored below the conversation stage. Keep generous whitespace but compress the welcome sheet at short desktop heights (under 760px). At 720px and below, switch to a single-column welcome sheet, narrow outer gutters to 18px, stack transcript labels above their content, and simplify masthead metadata. At 390px and below, tighten wordmark and composer controls. Honor small viewport heights and avoid overlap or horizontal scrolling.

## Elevation & Depth

Depth is mostly tonal and typographic: cool canvas behind near-white paper, fine borders, rules, and strong text hierarchy. Avoid floating dashboard cards and diffuse decorative shadows. The composer alone uses a restrained 3px structural shadow to anchor the main action surface; focus adds a subtle blue ring. Motion is limited to short interaction feedback and the loading indicator, and must respect reduced-motion preferences.

**The Flat-By-Default Rule.** Keep the reading canvas flat; use borders and tonal contrast for structure, with only the composer receiving a small anchoring shadow.

## Shapes

Controls and workbook marks are square-cornered (0px radius). Use fine, low-contrast strokes to define paper edges and note divisions. Repeating geometric marks—small diamonds, index bars, and ruled lines—should feel functional and sparse, not like a decorative grid. Focus rings remain clearly visible even though input borders are square.

## Components

### Buttons
- **Shape:** Square-cornered (0px radius), compact and plainly actionable.
- **Primary send:** Signal-dark fill, white text, minimum 122px wide and 40px tall; arrow icon sits beside the label. On narrow screens reduce the minimum width while retaining a usable target.
- **Hover / Focus:** Darken the send action on hover; keyboard focus uses a 3px cool-blue outline with offset. Disabled actions use a readable muted fill and not-allowed cursor.
- **Retry:** Paper background with danger-colored border and text; hover fills with danger color and white text.

### Chips
No chip/tag component is part of the current interface. Do not add filter-pill styling without a product need.

### Cards / Containers
- **Welcome sheet:** Open editorial layout on the canvas, not a card; the index rail and fine rules provide structure.
- **Composer:** Paper surface with a thin blue-gray border and a restrained structural shadow; internal padding is compact and responsive.
- **Transcript entries:** Flat note rows separated by fine rules, with a narrow speaker/index label and readable text column.

### Inputs / Fields
- **Style:** Borderless square textarea inside the bordered paper composer; transparent field background and dark ink text.
- **Focus:** The composer receives a cool-blue border and subtle focus halo; suppress duplicate outline on its nested textarea.
- **Error / Disabled:** Disable input while the request is pending; errors use clear danger-colored text and an explicit retry action.
- **Keyboard:** Enter submits; Shift+Enter inserts a new line. Do not submit while an IME composition is active.

### Navigation
The masthead contains a compact text wordmark and a small paper-note mark; it is not a multi-section navigation bar. Session status is secondary metadata and simplifies on mobile.

### Signature Component
The indexed study note is the defining pattern: a small “问/答” mark, role label, and a clearly readable text column divided by a fine rule. Keep the question and answer as separate, independent notes rather than synthetic chat bubbles.

## Do's and Don'ts

### Do:
- **Do** use the cool paper, dark ink, and signal-orange hierarchy for study surfaces.
- **Do** preserve a single reading column and keep the composer anchored beneath the conversation.
- **Do** use generous body leading and keep answer text to a readable measure.
- **Do** keep notes temporary and clearly communicate that refresh clears the current page.
- **Do** preserve keyboard focus visibility, disabled/error states, and reduced-motion support.
- **Do** keep the layout single-column and touch-friendly at narrow viewport widths.

### Don't:
- **Don't** add a fake chat history, persistent sidebar, or dashboard navigation to this phase-one surface.
- **Don't** imply persistence, RAG, tool use, or agent workflows that are not implemented.
- **Don't** store or expose model credentials in the frontend.
- **Don't** turn the orange accent into a large decorative background or add ornamental card stacks.
- **Don't** introduce rounded-pill controls or generic chat bubbles that contradict the workbook language.
