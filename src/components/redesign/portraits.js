// The team's portraits (src/assets/people/, named as slugOf in
// src/data/redesign.js writes a name). A person without a file gets a
// placeholder print.

/** @type {Record<string, import("astro").ImageMetadata>} */
const files = import.meta.glob(
  "../../assets/people/*.{jpg,jpeg,png,webp,avif}",
  { eager: true, import: "default" },
);

/**
 * A person's portrait, by the slug of their name.
 * @param {string} slug
 * @returns {import("astro").ImageMetadata | undefined}
 */
export function portraitOf(slug) {
  const found = Object.keys(files).find((path) =>
    path.slice(path.lastIndexOf("/") + 1).startsWith(`${slug}.`),
  );
  return found ? files[found] : undefined;
}
