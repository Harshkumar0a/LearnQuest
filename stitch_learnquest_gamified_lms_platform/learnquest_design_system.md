---
name: "LEARNQUEST"
description: "Tactile, gamified learning management design system pairing deep emerald-teal focus surfaces with warm amber XP and streak accents across light and dark modes."
---

## Overview

LEARNQUEST is a modern, gamified Learning Management System designed to feel calm, rewarding, and tactile. It pairs a serene, low-glare emerald-mint light surface (and deep pine-slate dark surface) with crisp tonal card layering and energetic warm-amber accents reserved for XP, streaks, and mastery milestones. The interface balances focused study ergonomics—especially during distraction-free MCQ practice and flashcard revision—with playful micro-interactions and clear progress feedback.

## Colors

The palette anchors focus in deep emerald-teal (`primary`) and reserves warm amber (`secondary`) for gamification rewards, XP bars, and daily streak indicators. Status colors (`success`, `warning`, `error`) carry semantic meaning only. Every `on-<role>` foreground pair meets WCAG AA contrast across both light and dark modes.

```yaml
colors:
  success: "#15803D"
  on-success: "#FFFFFF"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  light:
    primary: "#005C55"
    on-primary: "#FFFFFF"
    primary-container: "#0F766E"
    on-primary-container: "#A3FAEF"
    secondary: "#904D00"
    on-secondary: "#FFFFFF"
    secondary-container: "#FE932C"
    on-secondary-container: "#663500"
    tertiary: "#7F4025"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#9C573A"
    on-tertiary-container: "#FFE5DB"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7FAF8"
    on-background: "#181C1C"
    surface: "#F7FAF8"
    surface-dim: "#D7DBD9"
    surface-bright: "#F7FAF8"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F4F3"
    surface-container: "#EBEFED"
    surface-container-high: "#E5E9E7"
    surface-container-highest: "#E0E3E1"
    on-surface: "#181C1C"
    surface-variant: "#D9E5E2"
    on-surface-variant: "#3E4947"
    outline: "#6E7977"
    outline-variant: "#BDC9C6"
    inverse-surface: "#2D3130"
    inverse-on-surface: "#EEF1F0"
    inverse-primary: "#80D5CB"
  dark:
    primary: "#80D5CB"
    on-primary: "#003733"
    primary-container: "#0F766E"
    on-primary-container: "#A3FAEF"
    secondary: "#FFB77D"
    on-secondary: "#4D2600"
    secondary-container: "#D97707"
    on-secondary-container: "#3C1C00"
    tertiary: "#FFB598"
    on-tertiary: "#552007"
    tertiary-container: "#9C573A"
    on-tertiary-container: "#FFE5DB"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101414"
    on-background: "#E0E3E1"
    surface: "#101414"
    surface-dim: "#101414"
    surface-bright: "#363A39"
    surface-container-lowest: "#0B0F0E"
    surface-container-low: "#181C1C"
    surface-container: "#1C2020"
    surface-container-high: "#262B2A"
    surface-container-highest: "#313635"
    on-surface: "#E0E3E1"
    surface-variant: "#3E4947"
    on-surface-variant: "#BDC9C6"
    outline: "#889391"
    outline-variant: "#3E4947"
    inverse-surface: "#E0E3E1"
    inverse-on-surface: "#2D3130"
    inverse-primary: "#006A63"
```

## Typography

**Space Grotesk** drives display and headline hierarchy with geometric clarity. **Instrument Sans** handles all body copy, navigation, and UI labels for effortless long-form reading. **Space Mono** renders timers, XP counters, and code/formula snippets with crisp tabular alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

LEARNQUEST uses a mobile-first fluid grid that scales to a desktop shell with a fixed 240px left navigation sidebar (`lg:flex`) and a persistent mobile bottom navigation bar (`lg:hidden`, 68px height). Distraction-free test and revision screens hide the global sidebar/bottom nav in favor of a focused top utility bar. Spacing follows a strict 4px/8px base rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal surface layering (`surface` -> `surface-container-low` -> `surface-container-lowest`) paired with subtle `outline-variant` hairline borders and whisper-soft ambient shadows. Primary action buttons and active quiz option tiles use a subtle tactile bottom-lip shadow (`shadow-sm`) that depresses on `:active` for physical, game-like feedback.

## Shapes

Tactile Elevated geometry uses 16px (`lg`) for primary cards, 12px (`DEFAULT`) for buttons and form inputs, 14px (`md`) for nested tiles, and full pills (`9999px`) for XP badges, streak chips, and filter tags.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 14px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Interactive feedback lands within 120ms so button presses, MCQ option selections, and theme toggles feel immediate. Surface transitions and progress bars ease out over 240ms, while flashcard 3D flips take 380ms. All animations honor `prefers-reduced-motion` and animate only `transform` and `opacity`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  card-flip:
    duration: 380ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Encouraging, clear, and focused—never patronizing or hyper-arcade. Celebrate milestones ("18-day streak locked in") without clutter.
- **Capitalisation:** Sentence case for headings, buttons, navigation labels, and empty states.
- **Terminology:** Use *Subject*, *Module*, *Topic*, *Quest*, *XP*, and *Streak* consistently across all screens.
- **Button labels:** Verb-first outcome labels ("Start practice", "Reveal answer", "Generate notes", "Create subject").
- **Empty, loading, and error states:** Every list and interactive generator provides a calm, actionable empty or error state with a single clear recovery action.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
