---
name: Yan AI Learning Coach
description: A clear, approachable place to work through technical questions.
colors:
  canvas: "#f0f4f5"
  paper: "#fbfcfc"
  ink: "#1b2c35"
  ink-soft: "#475b64"
  ink-muted: "#5d7179"
  line: "#d7e0e2"
  orange: "#c84b2f"
  orange-deep: "#9d361f"
  orange-soft: "#f8eae5"
  focus: "#145c78"
  danger: "#9a3026"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Segoe UI, sans-serif"
    fontSize: "clamp(2rem, 4.8vw, 3.3rem)"
    fontWeight: 650
    lineHeight: 1.22
    letterSpacing: "-0.035em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.8
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, PingFang SC, Hiragino Sans GB, Microsoft YaHei, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  sm: "8px"
  md: "14px"
  lg: "20px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.orange-deep}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "0 12px"
    size: "36px"
  textarea-chat:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "2px 3px"
    height: "25px"
  card-composer:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "11px 12px 9px 17px"
---

# Design System: Yan AI Learning Coach

## Overview

**Creative North Star: "The Soft-Spoken Study Companion"**

This is a focused workspace for learning Java, Python, and AI application engineering. Cool blue-gray gives the page a clear, quiet base; warm orange keeps the primary action recognizable. Softly rounded controls and restrained shadows make the interface approachable without turning the whole conversation into a stack of cards.

The conversation remains temporary and independent, one question per request. Streamed answers are the main content; the interface makes it easy to start, follow, and read without implying persistence or unimplemented agent capabilities.

**Key Characteristics:**
- Blue-gray reading canvas with warm orange for intentional emphasis.
- Rounded, tactile controls paired with open, unboxed answer content.
- A compact composer that grows with the question, not a permanently tall input panel.
- shadcn/ui primitives restyled to the product rather than left in a stock preset.

## Colors

The palette keeps its cool neutral foundation and warm signal accent while soft surfaces provide the new sense of ease.

### Primary
- **Deep Signal Orange** (#9d361f): Primary send action and small emphasis, with white text.
- **Signal Orange** (#c84b2f): Small graphic accents and activity status.
- **Clear Focus Blue** (#145c78): Keyboard focus and links, separate from action emphasis.

### Neutral
- **Cool Canvas** (#f0f4f5): Full-page background.
- **Paper White** (#fbfcfc): Composer and paper surfaces.
- **Dark Ink** (#1b2c35): Main text and headings.
- **Soft Ink** (#475b64): Supporting copy and secondary content.
- **Muted Ink** (#5d7179): Helper text and metadata; keep contrast legible.
- **Soft Rule** (#d7e0e2): Quiet structural separators.
- **Orange Wash** (#f8eae5): Warm, low-emphasis icon and status backgrounds.

**The Warm-Action Rule.** Orange marks actions and small moments of emphasis; it never becomes a large page background.

## Typography

**Display Font:** Native system sans-serif stack with platform Chinese fonts.
**Body Font:** Same system sans-serif stack for fluent Chinese and Latin technical names.
**Label Font:** Same UI stack; monospace is reserved for actual code.

**Character:** Clear and conversational. Headings are compact and confident; answer copy stays spacious enough for careful reading.

### Hierarchy
- **Display** (650, clamp(2rem, 4.8vw, 3.3rem), 1.22 line-height): Welcome heading.
- **Brand** (680, 15px): Compact masthead name.
- **Body** (400, 15px, 1.8 line-height): Assistant answers, with a measure near 72ch.
- **Supporting** (400, 14–15px, 1.6–1.75 line-height): Prompt examples and helper copy.

## Layout

A centered reading workspace holds the welcome introduction or the conversation, with a compact composer docked underneath. The welcome screen keeps three starter prompts close to the heading; at narrow widths, these become a simple vertical list. The conversation uses a small soft user bubble and an open assistant reading area, not mirrored message cards. At short desktop heights, compress the welcome spacing; at mobile widths, stack transcript labels, keep 16px input text, and preserve touch-sized actions. The composer starts at one line, grows with typed content, and scrolls internally after its four-line limit.

## Elevation & Depth

Use subtle layering instead of rigid outlines: the canvas recedes behind paper surfaces, with one soft shadow anchoring the composer. Suggestion prompts have a quiet fill and restrained border; assistant answers remain unboxed. Focus is conveyed with a clear blue ring, not extra decoration.

**The One-Lift Rule.** Give the composer gentle elevation; let the reading surface stay open and flat.

## Shapes

The interface uses rounded corners in proportion to role: soft 20px composer corners, 14–16px prompt and message shapes, and circular icon marks. Buttons are gently rounded, not pill-shaped by default. Borders are reserved for interactive surfaces and useful separation rather than outlining every block.

## Components

### Buttons
- **Primary send:** shadcn Button, 36px rounded-square action, deep signal fill, up-arrow icon. Disabled state is muted; focus keeps a visible blue ring.
- **Suggestion:** shadcn Button ghost variant, restyled as a compact softly rounded prompt row with a topic icon.
- **Retry:** shadcn Button secondary variant inside the failed response.
- **Stop:** same component, quiet neutral fill with stop icon.

### Cards / Containers
- **Composer:** shadcn Card anchors the form, lightly bordered and softly elevated. One-line input and controls share a compact footprint.
- **Conversation:** the transcript itself is not a card. User questions get a single muted bubble; assistant answers use the reading column.

### Inputs / Fields
- **Question field:** shadcn Textarea, starts at one line and grows with content to a four-line cap; after that, scroll within the field. Enter sends, Shift+Enter inserts a line, and IME composition never submits accidentally.
- **Focus:** the surrounding composer receives one blue focus halo; the textarea does not get a second ring.
- **Loading / errors:** show streaming state inline; errors name the issue, retain request ID when available, and offer retry.

### Signature Component
The compact growing composer is the defining interaction: it does not reserve space the current question has not used yet, but expands in place as the learner writes.

## Do's and Don'ts

### Do:
- **Do** keep the existing blue-gray and warm-orange color relationship.
- **Do** use shadcn primitives as the behavioral base and style them to this product.
- **Do** let answer content lead; keep the assistant reading area open.
- **Do** keep the prompt field compact when empty and grow it only as needed.
- **Do** preserve streaming, cancellation, Markdown safety, readable focus, and reduced motion.

### Don't:
- **Don't** reuse the previous zero-radius, hard-rule visual system.
- **Don't** stack identical cards around every message or section.
- **Don't** leave the stock shadcn preset colors or square component defaults untouched.
- **Don't** imply saved history or store model credentials in the frontend.
