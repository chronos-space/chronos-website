# Portraits

The People section of the redesigned homepage (`src/components/redesign/People.astro`)
shows a portrait for each person whose file is here; everyone else gets a
placeholder print with their initials.

- **Name:** the person's name in lower case with hyphens, as `slugOf` in
  `src/data/redesign.js` writes it: `razan-hmede.jpg`,
  `mohammad-el-hajj-hassan.webp`. JPEG, WebP, AVIF or PNG.
- **Shape:** portrait, 4:5 (for example 1200 × 1500). Other shapes are cropped
  to 4:5 from the centre.
- **Look:** shown in black and white, and in colour when pointed at, so
  photos taken in different places still sit together. A plain background
  and similar framing (head and shoulders) help most.
- The build makes the sizes the page needs; the originals can be large.

Their links (LinkedIn, GitHub) go in `PROFILES` in `src/data/redesign.js`, once
each person agrees to be linked.
