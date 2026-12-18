// The Work page's pictures (src/assets/work/, one per project, named after
// its id in src/data/work.js). A project without a file gets a panel with
// its field instead.

/** @type {Record<string, import("astro").ImageMetadata>} */
const files = import.meta.glob("../../assets/work/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
});

/**
 * A project's picture, by its id.
 * @param {string} id
 * @returns {import("astro").ImageMetadata | undefined}
 */
export function pictureOf(id) {
  const found = Object.keys(files).find((path) =>
    path.slice(path.lastIndexOf("/") + 1).startsWith(`${id}.`),
  );
  return found ? files[found] : undefined;
}
