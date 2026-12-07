- Keep design-combination palette colors as validated HSL triples and convert picker hex values at the UI boundary, because the site's theme renderer and stored presets share that format.
- Scope section colors through data-section markers and local semantic variables; shared header/footer markers apply across visitor pages without overriding button contrast.
- Render comparison designs with the same ComboPreview as library cards so previews use the same data and style interpretation.

- Apply storybook designs through the shared theme provider with both palettes, sections, fonts, and style tokens; mode switching must change only the mode so the selected design stays intact.
- Legacy announcements expose only active rows publicly and grant staff a separate read-all policy, so hidden records stay private without blocking editorial access.
