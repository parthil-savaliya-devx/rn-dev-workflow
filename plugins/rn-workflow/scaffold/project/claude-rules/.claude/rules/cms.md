---
paths:
  - 'src/components/sections/**'
  - 'src/mappers/**'
  - 'src/schemas/**'
  - 'src/graphql/**'
  - 'src/mocks/**'
---

# Wiring CMS-driven sections

_Delete this file if no page of the app comes from a CMS._

- **Honour every mobile setting by default**, resolved in the mapper — a setting that does nothing reads as a bug to the content team. Give a used / unused / desktop-only field list early; ask only where Figma has no design or clashes with the CMS.
- **A layout value the CMS sends is used as sent; one it doesn't send is Figma's.** Media is still the slot's width + its aspect ratio — never take a fixed height from the CMS.
- **A link the app can't open is no link** — the mapper drops it, so it isn't tappable. A dead tap is worse than none.
- **Once the live page answers, replace its mock with a snapshot of the live response** and assert it in the mapper test. Re-snapshot when the content changes.
- **Validate every field against the live API before relying on it** — use the `api-probe` skill. A renamed section type empties a page with no error: re-probe when a page goes blank.
