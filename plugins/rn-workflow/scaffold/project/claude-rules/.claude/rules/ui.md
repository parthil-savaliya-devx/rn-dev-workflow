---
paths:
  - 'src/components/**'
  - 'src/screens/**'
  - 'src/theme/**'
  - 'src/hooks/**'
---

# UI conventions

On top of `CLAUDE.md` → Hard Rules and tech-dna §1b, §8, §11a, §11b, §19.

- **Extend before you add.** Before proposing a shared component, check an existing core component doesn't already own the job — add a `variant` or take `children` instead. Content is `children`, never `label` / `title` / `icon` props. A part gets its own file only when a second component uses it.
- **No Figma constant block at the top of a screen** (`SIDE_INSET`, `DOCK_GAP` …). Each Figma number goes straight into `horizontalScale` / `verticalScale` / `moderateScale` at the style, with the node id in a comment; anything computed from layout (a keyboard lift, an offset) is a hook that takes those values as options.
- **Match a Figma colour by its hex**, whatever Figma names it: the token with that hex, or — only when none has it — a new token commented with its node id. Never a constant in the screen.
- **Large text changes layouts:** past `fontScale` 1.5 a side-by-side layout stacks (and sets `flexWrap: 'nowrap'`).

<!-- Add this project's own UI decisions as one bullet each (motion style, reference app for gestures, scroll bars …). -->
